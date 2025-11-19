// Production-optimized logging system
export enum LogLevel {
  ERROR = 'error',
  WARN = 'warn',
  INFO = 'info',
  DEBUG = 'debug'
}

export interface LogEntry {
  timestamp: string
  level: LogLevel
  message: string
  meta?: Record<string, any>
  requestId?: string
  userId?: string
  ip?: string
  userAgent?: string
}

class ProductionLogger {
  private isProduction = process.env.NODE_ENV === 'production'
  private logBuffer: LogEntry[] = []
  private flushInterval: NodeJS.Timeout | null = null
  private readonly bufferSize = 100
  private readonly flushDelay = 5000 // 5 seconds

  constructor() {
    this.startFlushInterval()
  }

  private startFlushInterval() {
    if (this.flushInterval) {
      clearInterval(this.flushInterval)
    }
    
    this.flushInterval = setInterval(() => {
      this.flush()
    }, this.flushDelay)
  }

  private createLogEntry(
    level: LogLevel,
    message: string,
    meta?: Record<string, any>
  ): LogEntry {
    return {
      timestamp: new Date().toISOString(),
      level,
      message,
      meta,
      requestId: this.getRequestId(),
      userId: this.getUserId(),
      ip: this.getClientIP(),
      userAgent: this.getUserAgent()
    }
  }

  private getRequestId(): string | undefined {
    // In a real implementation, this would come from request context
    return globalThis.__requestId
  }

  private getUserId(): string | undefined {
    // In a real implementation, this would come from session context
    return globalThis.__userId
  }

  private getClientIP(): string | undefined {
    // In a real implementation, this would come from request headers
    return globalThis.__clientIP
  }

  private getUserAgent(): string | undefined {
    // In a real implementation, this would come from request headers
    return globalThis.__userAgent
  }

  private async flush(): Promise<void> {
    if (this.logBuffer.length === 0) return

    const logsToFlush = [...this.logBuffer]
    this.logBuffer = []

    try {
      // In production, send to external logging service
      if (this.isProduction) {
        await this.sendToExternalService(logsToFlush)
      } else {
        // In development, just console.log
        logsToFlush.forEach(log => {
          console.log(`[${log.level.toUpperCase()}] ${log.timestamp}: ${log.message}`, log.meta || '')
        })
      }
    } catch (error) {
      console.error('Failed to flush logs:', error)
      // Re-add failed logs to buffer
      this.logBuffer.unshift(...logsToFlush)
    }
  }

  private async sendToExternalService(logs: LogEntry[]): Promise<void> {
    // This would integrate with services like:
    // - Datadog
    // - Loggly
    // - AWS CloudWatch
    // - Google Cloud Logging
    // - Sentry
    
    // For now, we'll just simulate the call
    if (process.env.LOGGING_SERVICE_URL) {
      try {
        const response = await fetch(process.env.LOGGING_SERVICE_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.LOGGING_SERVICE_TOKEN}`
          },
          body: JSON.stringify({ logs })
        })
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`)
        }
      } catch (error) {
        console.error('Failed to send logs to external service:', error)
        throw error
      }
    }
  }

  private async addToBuffer(entry: LogEntry): Promise<void> {
    this.logBuffer.push(entry)
    
    // Flush immediately if buffer is full
    if (this.logBuffer.length >= this.bufferSize) {
      await this.flush()
    }
  }

  async error(message: string, meta?: Record<string, any>): Promise<void> {
    const entry = this.createLogEntry(LogLevel.ERROR, message, meta)
    await this.addToBuffer(entry)
    
    // Also log to console for immediate visibility in production
    if (this.isProduction) {
      console.error(`[ERROR] ${entry.timestamp}: ${message}`, meta || '')
    }
  }

  async warn(message: string, meta?: Record<string, any>): Promise<void> {
    const entry = this.createLogEntry(LogLevel.WARN, message, meta)
    await this.addToBuffer(entry)
  }

  async info(message: string, meta?: Record<string, any>): Promise<void> {
    const entry = this.createLogEntry(LogLevel.INFO, message, meta)
    await this.addToBuffer(entry)
  }

  async debug(message: string, meta?: Record<string, any>): Promise<void> {
    if (!this.isProduction) {
      const entry = this.createLogEntry(LogLevel.DEBUG, message, meta)
      await this.addToBuffer(entry)
    }
  }

  // Performance monitoring
  async time(label: string): Promise<void> {
    if (!globalThis.__performanceTimers) {
      globalThis.__performanceTimers = new Map()
    }
    globalThis.__performanceTimers.set(label, process.hrtime())
  }

  async timeEnd(label: string): Promise<number> {
    const timers = globalThis.__performanceTimers as Map<string, [number, number]>
    const start = timers.get(label)
    
    if (!start) {
      await this.warn(`Timer '${label}' not found`)
      return 0
    }
    
    const end = process.hrtime(start)
    const duration = end[0] * 1000 + end[1] / 1000000 // Convert to milliseconds
    
    timers.delete(label)
    
    await this.info(`Timer '${label}' completed`, { duration: `${duration.toFixed(2)}ms` })
    
    return duration
  }

  // Error tracking
  async trackError(error: Error, context?: Record<string, any>): Promise<void> {
    const errorMeta = {
      name: error.name,
      message: error.message,
      stack: error.stack,
      context,
      timestamp: new Date().toISOString()
    }
    
    await this.error('Application error occurred', errorMeta)
    
    // In production, you might want to send this to error tracking services
    if (this.isProduction && process.env.SENTRY_DSN) {
      // This would integrate with Sentry or similar services
      // Sentry.captureException(error, { extra: context })
    }
  }

  // Request logging middleware helper
  logRequest(req: any, res: any, startTime: number): void {
    const duration = Date.now() - startTime
    const logData = {
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      userAgent: req.get('User-Agent'),
      ip: req.ip || req.connection.remoteAddress,
      timestamp: new Date().toISOString()
    }
    
    if (res.statusCode >= 400) {
      this.error(`HTTP ${res.statusCode} ${req.method} ${req.url}`, logData)
    } else {
      this.info(`HTTP ${res.statusCode} ${req.method} ${req.url}`, logData)
    }
  }

  // Cleanup
  async shutdown(): Promise<void> {
    if (this.flushInterval) {
      clearInterval(this.flushInterval)
    }
    await this.flush()
  }
}

// Global logger instance
export const logger = new ProductionLogger()

// Request context helpers (to be used in middleware)
export function setRequestContext(context: {
  requestId: string
  userId?: string
  clientIP?: string
  userAgent?: string
}): void {
  globalThis.__requestId = context.requestId
  globalThis.__userId = context.userId
  globalThis.__clientIP = context.clientIP
  globalThis.__userAgent = context.userAgent
}

export function clearRequestContext(): void {
  delete globalThis.__requestId
  delete globalThis.__userId
  delete globalThis.__clientIP
  delete globalThis.__userAgent
}

// Performance monitoring helpers
export async function measurePerformance<T>(
  label: string,
  fn: () => Promise<T>
): Promise<T> {
  await logger.time(label)
  try {
    return await fn()
  } finally {
    await logger.timeEnd(label)
  }
}

// Error handling wrapper
export async function withErrorHandling<T>(
  fn: () => Promise<T>,
  context?: Record<string, any>
): Promise<T> {
  try {
    return await fn()
  } catch (error) {
    if (error instanceof Error) {
      await logger.trackError(error, context)
    } else {
      await logger.error('Unknown error occurred', { error, context })
    }
    throw error
  }
}