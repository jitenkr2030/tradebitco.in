import { NextRequest, NextResponse } from 'next/server'
import { monitoringService } from '@/lib/monitoring/monitoring-service'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '100')
    const history = searchParams.get('history') === 'true'

    if (history) {
      // Get metrics history
      const metrics = monitoringService.getMetricsHistory(limit)
      return NextResponse.json({
        success: true,
        data: {
          metrics,
          count: metrics.length,
          timestamp: new Date().toISOString(),
        },
      })
    } else {
      // Get current metrics
      const metrics = monitoringService.getCurrentMetrics()
      return NextResponse.json({
        success: true,
        data: {
          metrics,
          timestamp: new Date().toISOString(),
        },
      })
    }
  } catch (error) {
    console.error('Monitoring metrics error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    )
  }
}