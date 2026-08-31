import { createClient, type RedisClientType } from 'redis'

// Redis client - created lazily only when REDIS_URL is available
let redisClient: RedisClientType | null = null
let isConnected = false

/**
 * Lazily create and connect the Redis client.
 * Returns null if REDIS_URL is not configured (e.g. during build or without Redis).
 */
function getRedisClient(): RedisClientType | null {
  if (!process.env.REDIS_URL) {
    return null
  }

  if (redisClient) {
    return redisClient
  }

  redisClient = createClient({
    url: process.env.REDIS_URL,
    socket: {
      reconnectStrategy: (retries) => Math.min(retries * 50, 1000),
    },
  })

  redisClient.on('error', (err) => {
    console.error('Redis Client Error:', err)
    isConnected = false
  })

  redisClient.on('connect', () => {
    console.log('Connected to Redis')
  })

  redisClient.on('reconnecting', () => {
    console.log('Reconnecting to Redis...')
  })

  redisClient.on('ready', () => {
    console.log('Redis client is ready')
    isConnected = true
  })

  return redisClient
}

// Interface for cache options
interface CacheOptions {
  ttl?: number // Time to live in seconds
  keyPrefix?: string
}

// Cache service class
export class RedisCacheService {
  /**
   * Ensure Redis client is connected before operations.
   * Returns false if Redis is not available.
   */
  private async ensureConnected(): Promise<boolean> {
    const client = getRedisClient()
    if (!client) return false

    if (!isConnected) {
      try {
        await client.connect()
        isConnected = true
      } catch {
        isConnected = false
      }
    }
    return isConnected
  }

  /**
   * Get value from cache
   */
  async get<T>(key: string, options?: CacheOptions): Promise<T | null> {
    if (!(await this.ensureConnected())) {
      return null
    }

    try {
      const fullKey = options?.keyPrefix ? `${options.keyPrefix}:${key}` : key
      const value = await redisClient!.get(fullKey)

      if (!value) {
        return null
      }

      return JSON.parse(value) as T
    } catch (error) {
      console.error('Cache get error:', error)
      return null
    }
  }

  /**
   * Set value in cache
   */
  async set<T>(key: string, value: T, options?: CacheOptions): Promise<void> {
    if (!(await this.ensureConnected())) {
      return
    }

    try {
      const fullKey = options?.keyPrefix ? `${options.keyPrefix}:${key}` : key
      const serializedValue = JSON.stringify(value)

      if (options?.ttl) {
        await redisClient!.setEx(fullKey, options.ttl, serializedValue)
      } else {
        await redisClient!.set(fullKey, serializedValue)
      }
    } catch (error) {
      console.error('Cache set error:', error)
    }
  }

  /**
   * Delete value from cache
   */
  async delete(key: string, options?: CacheOptions): Promise<void> {
    if (!(await this.ensureConnected())) {
      return
    }

    try {
      const fullKey = options?.keyPrefix ? `${options.keyPrefix}:${key}` : key
      await redisClient!.del(fullKey)
    } catch (error) {
      console.error('Cache delete error:', error)
    }
  }

  /**
   * Clear all cache with optional prefix
   */
  async clear(options?: CacheOptions): Promise<void> {
    if (!(await this.ensureConnected())) {
      return
    }

    try {
      if (options?.keyPrefix) {
        const keys = await redisClient!.keys(`${options.keyPrefix}:*`)
        if (keys.length > 0) {
          await redisClient!.del(keys)
        }
      } else {
        await redisClient!.flushDb()
      }
    } catch (error) {
      console.error('Cache clear error:', error)
    }
  }

  /**
   * Check if key exists in cache
   */
  async exists(key: string, options?: CacheOptions): Promise<boolean> {
    if (!(await this.ensureConnected())) {
      return false
    }

    try {
      const fullKey = options?.keyPrefix ? `${options.keyPrefix}:${key}` : key
      const result = await redisClient!.exists(fullKey)
      return result === 1
    } catch (error) {
      console.error('Cache exists error:', error)
      return false
    }
  }

  /**
   * Get TTL for a key
   */
  async ttl(key: string, options?: CacheOptions): Promise<number> {
    if (!(await this.ensureConnected())) {
      return -1
    }

    try {
      const fullKey = options?.keyPrefix ? `${options.keyPrefix}:${key}` : key
      return await redisClient!.ttl(fullKey)
    } catch (error) {
      console.error('Cache TTL error:', error)
      return -1
    }
  }

  /**
   * Set TTL for a key
   */
  async expire(key: string, ttl: number, options?: CacheOptions): Promise<void> {
    if (!(await this.ensureConnected())) {
      return
    }

    try {
      const fullKey = options?.keyPrefix ? `${options.keyPrefix}:${key}` : key
      await redisClient!.expire(fullKey, ttl)
    } catch (error) {
      console.error('Cache expire error:', error)
    }
  }

  /**
   * Increment value in cache
   */
  async increment(key: string, increment = 1, options?: CacheOptions): Promise<number> {
    if (!(await this.ensureConnected())) {
      return 0
    }

    try {
      const fullKey = options?.keyPrefix ? `${options.keyPrefix}:${key}` : key
      return await redisClient!.incrBy(fullKey, increment)
    } catch (error) {
      console.error('Cache increment error:', error)
      return 0
    }
  }

  /**
   * Get multiple values from cache
   */
  async mget<T>(keys: string[], options?: CacheOptions): Promise<(T | null)[]> {
    if (!(await this.ensureConnected())) {
      return keys.map(() => null)
    }

    try {
      const fullKeys = keys.map(key => options?.keyPrefix ? `${options.keyPrefix}:${key}` : key)
      const values = await redisClient!.mGet(fullKeys)

      return values.map(value => {
        if (!value) return null
        try {
          return JSON.parse(value) as T
        } catch {
          return null
        }
      })
    } catch (error) {
      console.error('Cache mget error:', error)
      return keys.map(() => null)
    }
  }

  /**
   * Set multiple values in cache
   */
  async mset<T>(keyValuePairs: [string, T][], options?: CacheOptions): Promise<void> {
    if (!(await this.ensureConnected())) {
      return
    }

    try {
      const pairs: string[] = []

      for (const [key, value] of keyValuePairs) {
        const fullKey = options?.keyPrefix ? `${options.keyPrefix}:${key}` : key
        pairs.push(fullKey, JSON.stringify(value))
      }

      await redisClient!.mSet(pairs)

      // Set TTL if provided
      if (options?.ttl) {
        for (const [key] of keyValuePairs) {
          const fullKey = options?.keyPrefix ? `${options.keyPrefix}:${key}` : key
          await redisClient!.expire(fullKey, options.ttl)
        }
      }
    } catch (error) {
      console.error('Cache mset error:', error)
    }
  }

  /**
   * Get cache statistics
   */
  async getStats(): Promise<{
    connected: boolean
    keyCount: number
    memoryUsage: string
    hitRate?: number
  }> {
    if (!(await this.ensureConnected())) {
      return {
        connected: false,
        keyCount: 0,
        memoryUsage: '0B',
      }
    }

    try {
      const info = await redisClient!.info('memory')
      const keyCount = await redisClient!.dbSize()

      // Parse memory usage from Redis info
      const memoryMatch = info.match(/used_memory_human:([^\r\n]+)/)
      const memoryUsage = memoryMatch ? memoryMatch[1] : '0B'

      return {
        connected: true,
        keyCount,
        memoryUsage,
      }
    } catch (error) {
      console.error('Cache stats error:', error)
      return {
        connected: false,
        keyCount: 0,
        memoryUsage: '0B',
      }
    }
  }

  /**
   * Close Redis connection
   */
  async disconnect(): Promise<void> {
    if (isConnected && redisClient) {
      try {
        await redisClient.quit()
        isConnected = false
      } catch (error) {
        console.error('Redis disconnect error:', error)
      }
    }
  }

  /**
   * Check if Redis is connected
   */
  isRedisConnected(): boolean {
    return isConnected
  }
}

// Export singleton instance
export const redisCache = new RedisCacheService()

// Export convenience functions
export const cache = {
  get: <T>(key: string, options?: CacheOptions) => redisCache.get<T>(key, options),
  set: <T>(key: string, value: T, options?: CacheOptions) => redisCache.set<T>(key, value, options),
  delete: (key: string, options?: CacheOptions) => redisCache.delete(key, options),
  clear: (options?: CacheOptions) => redisCache.clear(options),
  exists: (key: string, options?: CacheOptions) => redisCache.exists(key, options),
  ttl: (key: string, options?: CacheOptions) => redisCache.ttl(key, options),
  expire: (key: string, ttl: number, options?: CacheOptions) => redisCache.expire(key, ttl, options),
  increment: (key: string, increment?: number, options?: CacheOptions) => redisCache.increment(key, increment, options),
  mget: <T>(keys: string[], options?: CacheOptions) => redisCache.mget<T>(keys, options),
  mset: <T>(keyValuePairs: [string, T][], options?: CacheOptions) => redisCache.mset<T>(keyValuePairs, options),
  getStats: () => redisCache.getStats(),
  disconnect: () => redisCache.disconnect(),
  isConnected: () => redisCache.isRedisConnected(),
}
