import { NextRequest, NextResponse } from 'next/server'
import { monitoringService } from '@/lib/monitoring/monitoring-service'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const activeOnly = searchParams.get('active') === 'true'
    const limit = parseInt(searchParams.get('limit') || '100')

    let alerts
    if (activeOnly) {
      alerts = monitoringService.getActiveAlerts()
    } else {
      alerts = monitoringService.getAllAlerts(limit)
    }

    return NextResponse.json({
      success: true,
      data: {
        alerts,
        count: alerts.length,
        activeCount: alerts.filter(a => !a.resolved).length,
        timestamp: new Date().toISOString(),
      },
    })
  } catch (error) {
    console.error('Monitoring alerts error:', error)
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

    if (!action || !data) {
      return NextResponse.json(
        { error: 'Action and data are required' },
        { status: 400 }
      )
    }

    let result

    switch (action) {
      case 'resolve_alert':
        result = await monitoringService.resolveAlert(data.alertId)
        return NextResponse.json({
          success: result,
          message: result ? 'Alert resolved successfully' : 'Failed to resolve alert',
          timestamp: new Date().toISOString(),
        })

      case 'add_rule':
        const ruleId = monitoringService.addAlertRule(data)
        return NextResponse.json({
          success: true,
          data: { ruleId },
          message: 'Alert rule added successfully',
          timestamp: new Date().toISOString(),
        })

      case 'update_rule':
        result = monitoringService.updateAlertRule(data.ruleId, data.updates)
        return NextResponse.json({
          success: result,
          message: result ? 'Alert rule updated successfully' : 'Failed to update alert rule',
          timestamp: new Date().toISOString(),
        })

      case 'delete_rule':
        result = monitoringService.deleteAlertRule(data.ruleId)
        return NextResponse.json({
          success: result,
          message: result ? 'Alert rule deleted successfully' : 'Failed to delete alert rule',
          timestamp: new Date().toISOString(),
        })

      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        )
    }
  } catch (error) {
    console.error('Monitoring alerts POST error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    )
  }
}