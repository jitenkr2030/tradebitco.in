import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createPerformanceOptimizer } from '@/lib/performance/optimization'

// Default optimization configuration
const defaultConfig = {
  cache: {
    maxSize: 1024, // 1GB
    defaultTTL: 300000, // 5 minutes
    cleanupInterval: 60000, // 1 minute
    enableCompression: true,
    enableSerialization: true,
    strategies: ['lru', 'lfu', 'fifo', 'random'] as ('lru' | 'lfu' | 'fifo' | 'random')[]
  },
  database: {
    enableQueryOptimization: true,
    enableConnectionPooling: true,
    maxConnections: 100,
    queryTimeout: 30000, // 30 seconds
    slowQueryThreshold: 5000, // 5 seconds
    enableIndexHints: true
  },
  api: {
    enableRateLimiting: true,
    enableCaching: true,
    enableCompression: true,
    maxConcurrentRequests: 1000,
    requestTimeout: 10000 // 10 seconds
  },
  monitoring: {
    enableMetricsCollection: true,
    metricsInterval: 5000, // 5 seconds
    enableAlerting: true,
    alertThresholds: {
      cpu: 80,
      memory: 85,
      responseTime: 1000,
      errorRate: 0.02
    }
  }
}

// Global performance optimizer instance
let performanceOptimizer: any = null

// Input validation schemas
const CacheOperationSchema = z.object({
  operation: z.enum(['set', 'get', 'delete', 'clear']),
  key: z.string().optional(),
  value: z.any().optional(),
  ttl: z.number().positive().optional(),
  metadata: z.record(z.string(), z.any()).optional()
})

const QueryExecutionSchema = z.object({
  query: z.string().min(1, 'Query is required'),
  parameters: z.record(z.string(), z.any()).optional(),
  useCache: z.boolean().default(true),
  optimize: z.boolean().default(true)
})

const QueryOptimizationSchema = z.object({
  query: z.string().min(1, 'Query is required'),
  parameters: z.record(z.string(), z.any()).optional()
})

const RateLimitCheckSchema = z.object({
  identifier: z.string().min(1, 'Identifier is required'),
  limit: z.number().positive('Limit must be positive'),
  window: z.number().positive('Window must be positive') // in milliseconds
})

const MetricsQuerySchema = z.object({
  type: z.enum(['cache', 'query', 'performance', 'optimizations']).optional(),
  limit: z.number().positive().optional().default(100),
  query: z.string().optional()
})

const ConfigUpdateSchema = z.object({
  cache: z.object({
    maxSize: z.number().positive().optional(),
    defaultTTL: z.number().positive().optional(),
    cleanupInterval: z.number().positive().optional(),
    enableCompression: z.boolean().optional(),
    enableSerialization: z.boolean().optional(),
    strategies: z.array(z.enum(['lru', 'lfu', 'fifo', 'random'])).optional()
  }).optional(),
  database: z.object({
    enableQueryOptimization: z.boolean().optional(),
    enableConnectionPooling: z.boolean().optional(),
    maxConnections: z.number().positive().optional(),
    queryTimeout: z.number().positive().optional(),
    slowQueryThreshold: z.number().positive().optional(),
    enableIndexHints: z.boolean().optional()
  }).optional(),
  api: z.object({
    enableRateLimiting: z.boolean().optional(),
    enableCaching: z.boolean().optional(),
    enableCompression: z.boolean().optional(),
    maxConcurrentRequests: z.number().positive().optional(),
    requestTimeout: z.number().positive().optional()
  }).optional(),
  monitoring: z.object({
    enableMetricsCollection: z.boolean().optional(),
    metricsInterval: z.number().positive().optional(),
    enableAlerting: z.boolean().optional(),
    alertThresholds: z.object({
      cpu: z.number().min(0).max(100).optional(),
      memory: z.number().min(0).max(100).optional(),
      responseTime: z.number().positive().optional(),
      errorRate: z.number().min(0).max(1).optional()
    }).optional()
  }).optional()
})

const OptimizationApplySchema = z.object({
  optimizationId: z.string().min(1, 'Optimization ID is required')
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { action, data } = body

    if (!action || !data) {
      return NextResponse.json(
        { error: 'Action and data are required' },
        { status: 400 }
      )
    }

    // Initialize performance optimizer if not exists
    if (!performanceOptimizer) {
      performanceOptimizer = createPerformanceOptimizer(defaultConfig)
    }

    switch (action) {
      case 'cache_operation':
        return await handleCacheOperation(data)
      
      case 'execute_query':
        return await handleExecuteQuery(data)
      
      case 'optimize_query':
        return await handleOptimizeQuery(data)
      
      case 'check_rate_limit':
        return await handleCheckRateLimit(data)
      
      case 'apply_optimization':
        return await handleApplyOptimization(data)
      
      case 'update_config':
        return await handleUpdateConfig(data)
      
      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        )
    }
  } catch (error) {
    console.error('Performance API error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    )
  }
}

async function handleCacheOperation(data: unknown) {
  const validatedData = CacheOperationSchema.parse(data)
  
  switch (validatedData.operation) {
    case 'set':
      if (!validatedData.key || validatedData.value === undefined) {
        return NextResponse.json(
          { error: 'Key and value are required for set operation' },
          { status: 400 }
        )
      }
      performanceOptimizer.set(
        validatedData.key,
        validatedData.value,
        validatedData.ttl,
        validatedData.metadata
      )
      return NextResponse.json({
        success: true,
        message: 'Cache entry set successfully',
        key: validatedData.key,
        timestamp: new Date().toISOString()
      })
      
    case 'get':
      if (!validatedData.key) {
        return NextResponse.json(
          { error: 'Key is required for get operation' },
          { status: 400 }
        )
      }
      const value = performanceOptimizer.get(validatedData.key)
      return NextResponse.json({
        success: true,
        data: {
          key: validatedData.key,
          value,
          found: value !== null,
          timestamp: new Date().toISOString()
        }
      })
      
    case 'delete':
      if (!validatedData.key) {
        return NextResponse.json(
          { error: 'Key is required for delete operation' },
          { status: 400 }
        )
      }
      const deleted = performanceOptimizer.delete(validatedData.key)
      return NextResponse.json({
        success: true,
        data: {
          key: validatedData.key,
          deleted,
          timestamp: new Date().toISOString()
        }
      })
      
    case 'clear':
      performanceOptimizer.clear()
      return NextResponse.json({
        success: true,
        message: 'Cache cleared successfully',
        timestamp: new Date().toISOString()
      })
      
    default:
      return NextResponse.json(
        { error: 'Invalid cache operation' },
        { status: 400 }
      )
  }
}

async function handleExecuteQuery(data: unknown) {
  const validatedData = QueryExecutionSchema.parse(data)
  
  try {
    const result = await performanceOptimizer.executeQuery(
      validatedData.query,
      validatedData.parameters
    )
    
    return NextResponse.json({
      success: true,
      data: {
        result: result.result,
        plan: result.plan,
        cached: false, // Would be true if result was from cache
        timestamp: new Date().toISOString()
      }
    })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Query execution failed' },
      { status: 500 }
    )
  }
}

async function handleOptimizeQuery(data: unknown) {
  const validatedData = QueryOptimizationSchema.parse(data)
  
  const optimization = performanceOptimizer.optimizeQuery(
    validatedData.query,
    validatedData.parameters
  )
  
  return NextResponse.json({
    success: true,
    data: {
      optimization,
      timestamp: new Date().toISOString()
    }
  })
}

async function handleCheckRateLimit(data: unknown) {
  const validatedData = RateLimitCheckSchema.parse(data)
  
  const allowed = performanceOptimizer.checkRateLimit(
    validatedData.identifier,
    validatedData.limit,
    validatedData.window
  )
  
  return NextResponse.json({
    success: true,
    data: {
      identifier: validatedData.identifier,
      allowed,
      limit: validatedData.limit,
      window: validatedData.window,
      timestamp: new Date().toISOString()
    }
  })
}

async function handleApplyOptimization(data: unknown) {
  const validatedData = OptimizationApplySchema.parse(data)
  
  const applied = performanceOptimizer.applyQueryOptimization(validatedData.optimizationId)
  
  if (!applied) {
    return NextResponse.json(
      { error: 'Optimization not found or already applied' },
      { status: 404 }
    )
  }
  
  return NextResponse.json({
    success: true,
    message: 'Query optimization applied successfully',
    optimizationId: validatedData.optimizationId,
    timestamp: new Date().toISOString()
  })
}

async function handleUpdateConfig(data: unknown) {
  const validatedData = ConfigUpdateSchema.parse(data)
  
  performanceOptimizer.updateConfig(validatedData)
  
  return NextResponse.json({
    success: true,
    message: 'Performance configuration updated successfully',
    updatedConfig: validatedData,
    timestamp: new Date().toISOString()
  })
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const type = searchParams.get('type')
  const limit = parseInt(searchParams.get('limit') || '100')
  const query = searchParams.get('query')

  // Initialize performance optimizer if not exists
  if (!performanceOptimizer) {
    performanceOptimizer = createPerformanceOptimizer(defaultConfig)
  }

  // If no type parameter, return API info
  if (!type) {
    return NextResponse.json({
      success: true,
      message: 'Performance Optimization API',
      version: '1.0.0',
      endpoints: {
        'POST /api/performance': {
          actions: [
            'cache_operation',
            'execute_query',
            'optimize_query',
            'check_rate_limit',
            'apply_optimization',
            'update_config'
          ]
        },
        'GET /api/performance': {
          actions: [
            'get_cache_stats',
            'get_query_plans',
            'get_performance_metrics',
            'get_query_optimizations'
          ],
          parameters: {
            type: 'optional',
            limit: 'optional',
            query: 'optional'
          }
        }
      },
      features: [
        'Multi-strategy caching (LRU, LFU, FIFO, Random)',
        'Query optimization and execution planning',
        'Rate limiting and throttling',
        'Performance metrics collection',
        'Real-time monitoring and alerting',
        'Memory management and cleanup',
        'Query analysis and optimization suggestions',
        'Configurable optimization parameters'
      ],
      cacheStrategies: ['lru', 'lfu', 'fifo', 'random'],
      optimizationTypes: ['index_suggestion', 'query_rewrite', 'join_optimization', 'partition_pruning'],
      monitoringMetrics: ['cpu', 'memory', 'database', 'network', 'cache', 'api'],
      configuration: defaultConfig,
      documentation: 'See API documentation for detailed request/response formats'
    })
  }

  try {
    switch (type) {
      case 'cache':
        return NextResponse.json({
          success: true,
          data: performanceOptimizer.getCacheStats(),
          timestamp: new Date().toISOString()
        })
      
      case 'query':
        return NextResponse.json({
          success: true,
          data: {
            plans: performanceOptimizer.getQueryPlans(query || undefined),
            totalPlans: performanceOptimizer.getQueryPlans().length,
            timestamp: new Date().toISOString()
          }
        })
      
      case 'performance':
        return NextResponse.json({
          success: true,
          data: {
            metrics: performanceOptimizer.getPerformanceMetrics(limit),
            totalMetrics: performanceOptimizer.getPerformanceMetrics().length,
            timestamp: new Date().toISOString()
          }
        })
      
      case 'optimizations':
        return NextResponse.json({
          success: true,
          data: {
            optimizations: performanceOptimizer.getQueryOptimizations(query || undefined),
            totalOptimizations: performanceOptimizer.getQueryOptimizations().length,
            timestamp: new Date().toISOString()
          }
        })
      
      default:
        return NextResponse.json(
          { error: 'Invalid type parameter' },
          { status: 400 }
        )
    }
  } catch (error) {
    console.error('Performance GET API error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    )
  }
}