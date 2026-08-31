import { NextRequest, NextResponse } from 'next/server'
import { monitoringService } from '@/lib/monitoring/monitoring-service'
import { checkCacheHealth } from '@/lib/cache/cache-middleware'

export async function GET(request: NextRequest) {
  try {
    const status = monitoringService.getStatus()
    const cacheHealth = await checkCacheHealth()
    
    // Get current metrics for health check
    const currentMetrics = monitoringService.getCurrentMetrics()
    
    // Determine overall health status
    let overallHealth = 'healthy'
    const issues: string[] = []
    
    if (!status.isRunning) {
      overallHealth = 'unhealthy'
      issues.push('Monitoring service is not running')
    }
    
    if (!cacheHealth.healthy) {
      overallHealth = 'degraded'
      issues.push('Cache service is unhealthy')
    }
    
    if (currentMetrics) {
      if (currentMetrics.system.cpu.usage > 90) {
        overallHealth = 'degraded'
        issues.push('High CPU usage')
      }
      
      if (currentMetrics.system.memory.usage > 90) {
        overallHealth = 'degraded'
        issues.push('High memory usage')
      }
      
      const errorRate = currentMetrics.application.requests.error / currentMetrics.application.requests.total
      if (errorRate > 0.1) {
        overallHealth = 'degraded'
        issues.push('High error rate')
      }
    }
    
    const activeAlerts = monitoringService.getActiveAlerts()
    if (activeAlerts.length > 0) {
      overallHealth = 'degraded'
      issues.push(`${activeAlerts.length} active alerts`)
    }

    return NextResponse.json({
      success: true,
      data: {
        overall: {
          status: overallHealth,
          issues,
          timestamp: new Date().toISOString(),
        },
        monitoring: status,
        cache: cacheHealth,
        health: {
          currentMetrics,
          activeAlertsCount: activeAlerts.length,
          criticalAlertsCount: activeAlerts.filter(a => a.type === 'critical').length,
          warningAlertsCount: activeAlerts.filter(a => a.type === 'warning').length,
        },
        uptime: process.uptime(),
        version: process.env.npm_package_version || '1.0.0',
        environment: process.env.NODE_ENV || 'development',
      },
    })
  } catch (error) {
    console.error('Monitoring status error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    )
  }
}