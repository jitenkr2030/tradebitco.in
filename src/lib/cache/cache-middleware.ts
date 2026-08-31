import { NextRequest, NextResponse } from 'next/server'
import { cache } from './redis-cache'

// Re-export cache for convenience
export { cache } from './redis-cache'

interface CacheMiddlewareOptions {
  ttl?: number // Time to live in seconds
  keyPrefix?: string
  varyBy?: string[] // Request properties to vary cache by
  skipCache?: (req: NextRequest) => boolean // Function to determine if cache should be skipped
}

/**
 * Cache middleware for Next.js API routes
 */
export function withCache(
  handler: (req: NextRequest) => Promise<NextResponse>,
  options: CacheMiddlewareOptions = {}
) {
  const {
    ttl = 300, // Default 5 minutes
    keyPrefix = 'api',
    varyBy = ['url'],
    skipCache,
  } = options

  return async (req: NextRequest): Promise<NextResponse> => {
    // Skip cache if conditions are met
    if (skipCache?.(req)) {
      return handler(req)
    }

    // Generate cache key based on request
    const cacheKey = await generateCacheKey(req, varyBy)

    try {
      // Try to get cached response
      const cachedResponse = await cache.get<{ data: any; headers: Record<string, string> }>(cacheKey, {
        keyPrefix,
      })

      if (cachedResponse) {
        // Return cached response with appropriate headers
        const response = NextResponse.json(cachedResponse.data, {
          headers: {
            ...cachedResponse.headers,
            'X-Cache': 'HIT',
            'Cache-Control': `public, max-age=${ttl}`,
          },
        })
        return response
      }

      // Execute handler and cache the response
      const response = await handler(req)
      const responseData = await response.json()

      // Cache the response
      await cache.set(
        cacheKey,
        {
          data: responseData,
          headers: Object.fromEntries(response.headers.entries()),
        },
        {
          ttl,
          keyPrefix,
        }
      )

      // Add cache header to response
      response.headers.set('X-Cache', 'MISS')
      response.headers.set('Cache-Control', `public, max-age=${ttl}`)

      return response
    } catch (error) {
      console.error('Cache middleware error:', error)
      // Fallback to original handler if cache fails
      return handler(req)
    }
  }
}

/**
 * Generate cache key based on request properties
 */
async function generateCacheKey(req: NextRequest, varyBy: string[]): Promise<string> {
  const url = req.nextUrl
  const keyParts: string[] = []

  for (const prop of varyBy) {
    switch (prop) {
      case 'url':
        keyParts.push(url.pathname + url.search)
        break
      case 'method':
        keyParts.push(req.method)
        break
      case 'headers':
        // Include specific headers that affect response
        const headers = ['authorization', 'cookie', 'accept-language']
        const headerValues = headers
          .map(header => req.headers.get(header))
          .filter(Boolean)
        if (headerValues.length > 0) {
          keyParts.push(headerValues.join('|'))
        }
        break
      case 'body':
        // For POST/PUT requests, include body hash
        if (['POST', 'PUT', 'PATCH'].includes(req.method)) {
          const body = await req.text()
          if (body) {
            // Simple hash function for body
            let hash = 0
            for (let i = 0; i < body.length; i++) {
              const char = body.charCodeAt(i)
              hash = (hash << 5) - hash + char
              hash = hash & hash // Convert to 32-bit integer
            }
            keyParts.push(Math.abs(hash).toString(36))
          }
        }
        break
      default:
        // Custom properties
        if (req[prop as keyof NextRequest]) {
          keyParts.push(String(req[prop as keyof NextRequest]))
        }
    }
  }

  return keyParts.join(':')
}

/**
 * Cache invalidation utilities
 */
export class CacheInvalidator {
  /**
   * Invalidate cache by pattern
   */
  static async invalidatePattern(pattern: string, keyPrefix?: string): Promise<void> {
    try {
      const fullPattern = keyPrefix ? `${keyPrefix}:${pattern}` : pattern
      const keys = await cache.getKeys?.(fullPattern) || []
      
      if (keys.length > 0) {
        await Promise.all(keys.map(key => cache.delete(key, { keyPrefix })))
      }
    } catch (error) {
      console.error('Cache invalidation error:', error)
    }
  }

  /**
   * Invalidate cache by URL pattern
   */
  static async invalidateByUrl(urlPattern: RegExp, keyPrefix?: string): Promise<void> {
    try {
      // This would require Redis SCAN operation or storing URL mappings
      // For now, we'll clear the entire prefix
      await cache.clear({ keyPrefix })
    } catch (error) {
      console.error('URL cache invalidation error:', error)
    }
  }

  /**
   * Invalidate cache for specific resource types
   */
  static async invalidateResource(
    resourceType: 'users' | 'markets' | 'orders' | 'portfolio' | 'analytics',
    resourceId?: string
  ): Promise<void> {
    const keyPrefix = `api:${resourceType}`
    
    if (resourceId) {
      // Invalidate specific resource
      await cache.delete(resourceId, { keyPrefix })
    } else {
      // Invalidate all resources of this type
      await cache.clear({ keyPrefix })
    }
  }
}

/**
 * Cache warming utilities
 */
export class CacheWarmer {
  /**
   * Warm cache for frequently accessed data
   */
  static async warmEssentialData(): Promise<void> {
    try {
      // Example: Warm market data
      await this.warmMarketData()
      
      // Example: Warm user preferences
      await this.warmUserPreferences()
      
      // Example: Warm system configuration
      await this.warmSystemConfig()
    } catch (error) {
      console.error('Cache warming error:', error)
    }
  }

  private static async warmMarketData(): Promise<void> {
    // Warm common market data
    const markets = ['BTCUSDT', 'ETHUSDT', 'BNBUSDT']
    
    for (const market of markets) {
      const cacheKey = `market:${market}`
      // In a real implementation, you would fetch actual market data
      const mockData = {
        symbol: market,
        price: Math.random() * 50000,
        volume: Math.random() * 1000000,
        timestamp: Date.now(),
      }
      
      await cache.set(cacheKey, mockData, {
        ttl: 60, // 1 minute for market data
        keyPrefix: 'markets',
      })
    }
  }

  private static async warmUserPreferences(): Promise<void> {
    // Warm common user preferences
    const preferences = {
      theme: 'dark',
      language: 'en',
      timezone: 'UTC',
      notifications: true,
    }
    
    await cache.set('default:preferences', preferences, {
      ttl: 3600, // 1 hour
      keyPrefix: 'users',
    })
  }

  private static async warmSystemConfig(): Promise<void> {
    // Warm system configuration
    const config = {
      maintenance: false,
      features: {
        trading: true,
        analytics: true,
        alerts: true,
      },
      limits: {
        maxOrders: 100,
        maxBots: 5,
      },
    }
    
    await cache.set('system:config', config, {
      ttl: 1800, // 30 minutes
      keyPrefix: 'system',
    })
  }
}

/**
 * Cache health check
 */
export async function checkCacheHealth(): Promise<{
  healthy: boolean
  connected: boolean
  latency?: number
  error?: string
}> {
  try {
    const start = Date.now()
    const isConnected = cache.isConnected()
    
    if (!isConnected) {
      return {
        healthy: false,
        connected: false,
        error: 'Redis not connected',
      }
    }

    // Test cache operation
    const testKey = 'health:check'
    const testValue = { timestamp: Date.now() }
    
    await cache.set(testKey, testValue, { ttl: 10 })
    const retrieved = await cache.get<{ timestamp: number }>(testKey)
    await cache.delete(testKey)
    
    if (!retrieved || retrieved.timestamp !== testValue.timestamp) {
      return {
        healthy: false,
        connected: true,
        error: 'Cache read/write test failed',
      }
    }

    const latency = Date.now() - start
    
    return {
      healthy: true,
      connected: true,
      latency,
    }
  } catch (error) {
    return {
      healthy: false,
      connected: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}