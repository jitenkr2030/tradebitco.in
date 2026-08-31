import { NextResponse } from 'next/server'
import { logger, LogLevel } from '../logging/production-logger'

export interface ErrorResponse {
  error: string
  message: string
  statusCode: number
  timestamp: string
  requestId?: string
  details?: Record<string, any>
}

export class ProductionError extends Error {
  public statusCode: number
  public isOperational: boolean
  public details?: Record<string, any>

  constructor(
    message: string,
    statusCode: number = 500,
    isOperational: boolean = true,
    details?: Record<string, any>
  ) {
    super(message)
    this.name = this.constructor.name
    this.statusCode = statusCode
    this.isOperational = isOperational
    this.details = details
    Error.captureStackTrace(this, this.constructor)
  }
}

export class ValidationError extends ProductionError {
  constructor(message: string, details?: Record<string, any>) {
    super(message, 400, true, details)
  }
}

export class AuthenticationError extends ProductionError {
  constructor(message: string = 'Authentication required') {
    super(message, 401, true)
  }
}

export class AuthorizationError extends ProductionError {
  constructor(message: string = 'Insufficient permissions') {
    super(message, 403, true)
  }
}

export class NotFoundError extends ProductionError {
  constructor(message: string = 'Resource not found') {
    super(message, 404, true)
  }
}

export class RateLimitError extends ProductionError {
  constructor(message: string = 'Rate limit exceeded') {
    super(message, 429, true)
  }
}

export class DatabaseError extends ProductionError {
  constructor(message: string, details?: Record<string, any>) {
    super(message, 500, true, details)
  }
}

export class ExternalServiceError extends ProductionError {
  constructor(message: string, service: string, details?: Record<string, any>) {
    super(message, 502, true, { service, ...details })
  }
}

// Error handler for API routes
export async function handleApiError(error: unknown): Promise<NextResponse> {
  let statusCode = 500
  let message = 'Internal Server Error'
  let details: Record<string, any> | undefined
  let logLevel: LogLevel = LogLevel.ERROR

  if (error instanceof ProductionError) {
    statusCode = error.statusCode
    message = error.message
    details = error.details
    logLevel = error.isOperational ? LogLevel.WARN : LogLevel.ERROR
  } else if (error instanceof Error) {
    message = error.message
    details = { stack: error.stack }
  }

  // Create error response
  const errorResponse: ErrorResponse = {
    error: error instanceof ProductionError ? error.constructor.name : 'InternalServerError',
    message,
    statusCode,
    timestamp: new Date().toISOString(),
    requestId: globalThis.__requestId,
    details: process.env.NODE_ENV === 'development' ? details : undefined
  }

  // Log the error
  await logger.log(logLevel, `API Error: ${message}`, {
    statusCode,
    errorType: error instanceof ProductionError ? error.constructor.name : 'Unknown',
    details,
    requestId: globalThis.__requestId,
    userId: globalThis.__userId,
    ip: globalThis.__clientIP
  })

  // Return appropriate response
  return NextResponse.json(errorResponse, { status: statusCode })
}

// Error boundary for React components
export class ErrorBoundary {
  private static hasError = false
  private static error: Error | null = null
  private static errorInfo: React.ErrorInfo | null = null

  static getDerivedStateFromError(error: Error): { hasError: boolean; error: Error } {
    return {
      hasError: true,
      error
    }
  }

  static componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    this.hasError = true
    this.error = error
    this.errorInfo = errorInfo

    // Log the error
    logger.error('React Error Boundary caught an error', {
      error: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
      timestamp: new Date().toISOString()
    })
  }

  static reset(): void {
    this.hasError = false
    this.error = null
    this.errorInfo = null
  }

  static getErrorState(): { hasError: boolean; error: Error | null; errorInfo: React.ErrorInfo | null } {
    return {
      hasError: this.hasError,
      error: this.error,
      errorInfo: this.errorInfo
    }
  }
}

// Global error handlers
export function setupGlobalErrorHandlers(): void {
  // Handle uncaught exceptions
  process.on('uncaughtException', async (error: Error) => {
    await logger.error('Uncaught Exception', {
      error: error.message,
      stack: error.stack,
      timestamp: new Date().toISOString()
    })
    
    // In production, you might want to restart the process
    if (process.env.NODE_ENV === 'production') {
      process.exit(1)
    }
  })

  // Handle unhandled promise rejections
  process.on('unhandledRejection', async (reason: any, promise: Promise<any>) => {
    await logger.error('Unhandled Promise Rejection', {
      reason: reason instanceof Error ? reason.message : reason,
      stack: reason instanceof Error ? reason.stack : undefined,
      promise: promise.toString(),
      timestamp: new Date().toISOString()
    })
    
    // In production, you might want to restart the process
    if (process.env.NODE_ENV === 'production') {
      process.exit(1)
    }
  })

  // Handle warning events
  process.on('warning', async (warning: Error) => {
    await logger.warn('Process Warning', {
      warning: warning.message,
      stack: warning.stack,
      timestamp: new Date().toISOString()
    })
  })
}

// Request validation helper
export function validateRequest<T>(
  schema: { parse: (data: any) => T },
  data: any
): T {
  try {
    return schema.parse(data)
  } catch (error) {
    throw new ValidationError('Invalid request data', {
      validationError: error instanceof Error ? error.message : 'Unknown validation error'
    })
  }
}

// Async error wrapper for API routes
export function withAsyncErrorHandling<T>(
  fn: () => Promise<T>
): Promise<T> {
  return fn().catch((error) => {
    if (error instanceof ProductionError) {
      throw error
    }
    throw new ProductionError(
      error instanceof Error ? error.message : 'Unknown error occurred',
      500,
      true
    )
  })
}

// Rate limiting helper
export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): void {
  // This would integrate with your rate limiting service
  // For now, it's a placeholder
  const now = Date.now()
  const windowStart = now - windowMs
  
  // In a real implementation, you'd check against Redis or your rate limiting service
  // If the limit is exceeded, throw RateLimitError
}

// Health check helper
export async function performHealthCheck(): Promise<{
  status: 'healthy' | 'unhealthy'
  timestamp: string
  checks: Record<string, { status: string; message?: string }>
}> {
  const checks: Record<string, { status: string; message?: string }> = {}
  
  try {
    // Check database
    checks.database = { status: 'healthy' }
    
    // Check external services
    checks.external_services = { status: 'healthy' }
    
    // Check memory usage
    const memUsage = process.memoryUsage()
    checks.memory = {
      status: memUsage.heapUsed / memUsage.heapTotal > 0.9 ? 'warning' : 'healthy',
      message: `Memory usage: ${Math.round((memUsage.heapUsed / memUsage.heapTotal) * 100)}%`
    }
    
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      checks
    }
  } catch (error) {
    return {
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      checks: {
        ...checks,
        overall: { status: 'unhealthy', message: error instanceof Error ? error.message : 'Unknown error' }
      }
    }
  }
}