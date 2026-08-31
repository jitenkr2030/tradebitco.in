import { NextRequest, NextResponse } from 'next/server'
import { databaseOptimizationService } from '@/lib/database/database-optimization'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const action = searchParams.get('action')

    switch (action) {
      case 'stats':
        const stats = await databaseOptimizationService.getDatabaseStats()
        return NextResponse.json({
          success: true,
          data: {
            stats,
            timestamp: new Date().toISOString(),
          },
        })

      case 'analyze':
        const analysis = await databaseOptimizationService.analyzeQueryPerformance()
        return NextResponse.json({
          success: true,
          data: {
            analysis,
            timestamp: new Date().toISOString(),
          },
        })

      default:
        return NextResponse.json({
          success: true,
          message: 'Database Optimization API',
          version: '1.0.0',
          endpoints: {
            'GET /api/database/optimization': {
              actions: ['stats', 'analyze'],
              description: 'Get database statistics and performance analysis'
            },
            'POST /api/database/optimization': {
              actions: ['optimize', 'indexes', 'cleanup'],
              description: 'Perform database optimization operations'
            }
          },
          features: [
            'Query performance analysis',
            'Index optimization',
            'Table optimization',
            'Database statistics',
            'Data cleanup'
          ],
          timestamp: new Date().toISOString(),
        })
    }
  } catch (error) {
    console.error('Database optimization GET error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { action, data } = body

    if (!action) {
      return NextResponse.json(
        { error: 'Action is required' },
        { status: 400 }
      )
    }

    let result

    switch (action) {
      case 'optimize':
        result = await databaseOptimizationService.optimizeTables()
        break

      case 'indexes':
        result = await databaseOptimizationService.createOptimizedIndexes()
        break

      case 'cleanup':
        const daysToKeep = data?.daysToKeep || 90
        result = await databaseOptimizationService.cleanupOldData(daysToKeep)
        break

      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        )
    }

    return NextResponse.json({
      success: result.success,
      data: {
        ...result,
        timestamp: new Date().toISOString(),
      },
    })
  } catch (error) {
    console.error('Database optimization POST error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    )
  }
}