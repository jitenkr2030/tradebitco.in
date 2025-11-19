import { NextRequest, NextResponse } from 'next/server'
import { checkCacheHealth, cache } from '@/lib/cache/cache-middleware'

export async function GET(request: NextRequest) {
  try {
    const health = await checkCacheHealth()
    
    // Get cache stats if available
    let stats: any | null = null
    if (health.connected) {
      try {
        stats = await cache.getStats()
      } catch (error) {
        console.error('Failed to get cache stats:', error)
      }
    }

    const response = {
      status: health.healthy ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      cache: {
        connected: health.connected,
        latency: health.latency,
        error: health.error,
        stats,
      },
    }

    const statusCode = health.healthy ? 200 : 503
    return NextResponse.json(response, { status: statusCode })
  } catch (error) {
    console.error('Cache health check error:', error)
    return NextResponse.json(
      {
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 503 }
    )
  }
}