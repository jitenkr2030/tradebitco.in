import { cache } from '@/lib/cache/redis-cache'

// Monitoring metrics interface
interface MonitoringMetrics {
  timestamp: number
  system: {
    cpu: {
      usage: number
      load: number[]
    }
    memory: {
      total: number
      used: number
      free: number
      usage: number
    }
    disk: {
      total: number
      used: number
      free: number
      usage: number
    }
    uptime: number
  }
  application: {
    requests: {
      total: number
      success: number
      error: number
      rate: number
    }
    response: {
      avgTime: number
      minTime: number
      maxTime: number
      p95Time: number
      p99Time: number
    }
    activeConnections: number
    memoryUsage: number
  }
  database: {
    connections: {
      active: number
      idle: number
      total: number
      max: number
    }
    queries: {
      total: number
      slow: number
      avgTime: number
    }
  }
  cache: {
    connected: boolean
    hitRate: number
    memoryUsage: string
    keyCount: number
    operations: {
      get: number
      set: number
      delete: number
    }
  }
}

// Alert interface
interface Alert {
  id: string
  type: 'info' | 'warning' | 'error' | 'critical'
  category: 'system' | 'application' | 'database' | 'cache' | 'security'
  title: string
  message: string
  timestamp: number
  resolved: boolean
  resolvedAt?: number
  metadata?: Record<string, any>
}

// Alert rule interface
interface AlertRule {
  id: string
  name: string
  description: string
  category: Alert['category']
  condition: (metrics: MonitoringMetrics) => boolean
  severity: Alert['type']
  enabled: boolean
  cooldown: number // Cooldown period in milliseconds
  lastTriggered?: number
}

// Monitoring service class
export class MonitoringService {
  private metrics: MonitoringMetrics[] = []
  private alerts: Alert[] = []
  private alertRules: AlertRule[] = []
  private isRunning = false
  private intervalId?: NodeJS.Timeout
  private maxMetricsHistory = 1000 // Keep last 1000 metrics entries

  constructor() {
    this.initializeDefaultAlertRules()
    // Only start monitoring at runtime, not during build
    if (typeof window !== 'undefined' || process.env.NODE_ENV === 'production') {
      this.startMonitoring()
    }
  }

  /**
   * Initialize default alert rules
   */
  private initializeDefaultAlertRules(): void {
    this.alertRules = [
      {
        id: 'high-cpu-usage',
        name: 'High CPU Usage',
        description: 'CPU usage exceeds 80%',
        category: 'system',
        condition: (metrics) => metrics.system.cpu.usage > 80,
        severity: 'warning',
        enabled: true,
        cooldown: 300000, // 5 minutes
      },
      {
        id: 'critical-cpu-usage',
        name: 'Critical CPU Usage',
        description: 'CPU usage exceeds 95%',
        category: 'system',
        condition: (metrics) => metrics.system.cpu.usage > 95,
        severity: 'critical',
        enabled: true,
        cooldown: 60000, // 1 minute
      },
      {
        id: 'high-memory-usage',
        name: 'High Memory Usage',
        description: 'Memory usage exceeds 85%',
        category: 'system',
        condition: (metrics) => metrics.system.memory.usage > 85,
        severity: 'warning',
        enabled: true,
        cooldown: 300000,
      },
      {
        id: 'critical-memory-usage',
        name: 'Critical Memory Usage',
        description: 'Memory usage exceeds 95%',
        category: 'system',
        condition: (metrics) => metrics.system.memory.usage > 95,
        severity: 'critical',
        enabled: true,
        cooldown: 60000,
      },
      {
        id: 'high-error-rate',
        name: 'High Error Rate',
        description: 'Application error rate exceeds 5%',
        category: 'application',
        condition: (metrics) => {
          const errorRate = metrics.application.requests.error / metrics.application.requests.total
          return errorRate > 0.05
        },
        severity: 'warning',
        enabled: true,
        cooldown: 300000,
      },
      {
        id: 'slow-response-time',
        name: 'Slow Response Time',
        description: 'Average response time exceeds 2 seconds',
        category: 'application',
        condition: (metrics) => metrics.application.response.avgTime > 2000,
        severity: 'warning',
        enabled: true,
        cooldown: 300000,
      },
      {
        id: 'database-connections-high',
        name: 'Database Connections High',
        description: 'Database connections exceed 80% of maximum',
        category: 'database',
        condition: (metrics) => {
          const usagePercentage = metrics.database.connections.total / metrics.database.connections.max
          return usagePercentage > 0.8
        },
        severity: 'warning',
        enabled: true,
        cooldown: 300000,
      },
      {
        id: 'cache-disconnected',
        name: 'Cache Disconnected',
        description: 'Redis cache is not connected',
        category: 'cache',
        condition: (metrics) => !metrics.cache.connected,
        severity: 'error',
        enabled: true,
        cooldown: 60000,
      },
      {
        id: 'low-cache-hit-rate',
        name: 'Low Cache Hit Rate',
        description: 'Cache hit rate below 70%',
        category: 'cache',
        condition: (metrics) => metrics.cache.hitRate < 0.7,
        severity: 'warning',
        enabled: true,
        cooldown: 300000,
      },
    ]
  }

  /**
   * Start monitoring
   */
  private startMonitoring(): void {
    if (this.isRunning) return

    this.isRunning = true
    this.intervalId = setInterval(async () => {
      try {
        await this.collectMetrics()
        await this.checkAlerts()
      } catch (error) {
        console.error('Monitoring error:', error)
      }
    }, 30000) // Collect metrics every 30 seconds

    console.log('Monitoring service started')
  }

  /**
   * Stop monitoring
   */
  public stopMonitoring(): void {
    if (!this.isRunning) return

    if (this.intervalId) {
      clearInterval(this.intervalId)
      this.intervalId = undefined
    }

    this.isRunning = false
    console.log('Monitoring service stopped')
  }

  /**
   * Collect system and application metrics
   */
  private async collectMetrics(): Promise<void> {
    try {
      const metrics: MonitoringMetrics = {
        timestamp: Date.now(),
        system: await this.getSystemMetrics(),
        application: await this.getApplicationMetrics(),
        database: await this.getDatabaseMetrics(),
        cache: await this.getCacheMetrics(),
      }

      // Add to history
      this.metrics.push(metrics)

      // Keep only recent metrics
      if (this.metrics.length > this.maxMetricsHistory) {
        this.metrics = this.metrics.slice(-this.maxMetricsHistory)
      }

      // Store in cache for quick access
      await cache.set('current-metrics', metrics, {
        ttl: 300, // 5 minutes
        keyPrefix: 'monitoring',
      })
    } catch (error) {
      console.error('Error collecting metrics:', error)
    }
  }

  /**
   * Get system metrics
   */
  private async getSystemMetrics(): Promise<MonitoringMetrics['system']> {
    // In a real implementation, you would use system monitoring libraries
    // For now, we'll simulate with mock data
    const mockCpuUsage = Math.random() * 100
    const mockMemoryUsage = Math.random() * 100
    const mockDiskUsage = Math.random() * 100

    return {
      cpu: {
        usage: mockCpuUsage,
        load: [mockCpuUsage * 0.8, mockCpuUsage * 0.9, mockCpuUsage],
      },
      memory: {
        total: 16 * 1024 * 1024 * 1024, // 16GB
        used: (16 * 1024 * 1024 * 1024 * mockMemoryUsage) / 100,
        free: (16 * 1024 * 1024 * 1024 * (100 - mockMemoryUsage)) / 100,
        usage: mockMemoryUsage,
      },
      disk: {
        total: 500 * 1024 * 1024 * 1024, // 500GB
        used: (500 * 1024 * 1024 * 1024 * mockDiskUsage) / 100,
        free: (500 * 1024 * 1024 * 1024 * (100 - mockDiskUsage)) / 100,
        usage: mockDiskUsage,
      },
      uptime: process.uptime() * 1000, // Convert to milliseconds
    }
  }

  /**
   * Get application metrics
   */
  private async getApplicationMetrics(): Promise<MonitoringMetrics['application']> {
    // In a real implementation, you would track actual application metrics
    // For now, we'll simulate with mock data
    const totalRequests = Math.floor(Math.random() * 1000) + 500
    const errorRate = Math.random() * 0.1 // 0-10% error rate
    const avgResponseTime = Math.random() * 3000 + 100 // 100-3100ms

    return {
      requests: {
        total: totalRequests,
        success: Math.floor(totalRequests * (1 - errorRate)),
        error: Math.floor(totalRequests * errorRate),
        rate: totalRequests / 30, // requests per second (30s interval)
      },
      response: {
        avgTime: avgResponseTime,
        minTime: avgResponseTime * 0.5,
        maxTime: avgResponseTime * 2,
        p95Time: avgResponseTime * 1.5,
        p99Time: avgResponseTime * 1.8,
      },
      activeConnections: Math.floor(Math.random() * 100) + 10,
      memoryUsage: process.memoryUsage().heapUsed,
    }
  }

  /**
   * Get database metrics
   */
  private async getDatabaseMetrics(): Promise<MonitoringMetrics['database']> {
    // In a real implementation, you would query database statistics
    // For now, we'll simulate with mock data
    const maxConnections = 100
    const activeConnections = Math.floor(Math.random() * maxConnections * 0.8)
    const idleConnections = Math.floor(Math.random() * 20)

    return {
      connections: {
        active: activeConnections,
        idle: idleConnections,
        total: activeConnections + idleConnections,
        max: maxConnections,
      },
      queries: {
        total: Math.floor(Math.random() * 10000) + 1000,
        slow: Math.floor(Math.random() * 100),
        avgTime: Math.random() * 100 + 10, // 10-110ms
      },
    }
  }

  /**
   * Get cache metrics
   */
  private async getCacheMetrics(): Promise<MonitoringMetrics['cache']> {
    try {
      const stats = await cache.getStats()
      return {
        connected: stats.connected,
        hitRate: 0.85, // Mock hit rate
        memoryUsage: stats.memoryUsage,
        keyCount: stats.keyCount,
        operations: {
          get: Math.floor(Math.random() * 10000) + 1000,
          set: Math.floor(Math.random() * 1000) + 100,
          delete: Math.floor(Math.random() * 100) + 10,
        },
      }
    } catch (error) {
      return {
        connected: false,
        hitRate: 0,
        memoryUsage: '0B',
        keyCount: 0,
        operations: {
          get: 0,
          set: 0,
          delete: 0,
        },
      }
    }
  }

  /**
   * Check alert conditions and trigger alerts if necessary
   */
  private async checkAlerts(): Promise<void> {
    if (this.metrics.length === 0) return

    const currentMetrics = this.metrics[this.metrics.length - 1]
    const now = Date.now()

    for (const rule of this.alertRules) {
      if (!rule.enabled) continue

      // Check cooldown
      if (rule.lastTriggered && now - rule.lastTriggered < rule.cooldown) {
        continue
      }

      // Check condition
      if (rule.condition(currentMetrics)) {
        await this.triggerAlert(rule, currentMetrics)
        rule.lastTriggered = now
      }
    }
  }

  /**
   * Trigger an alert
   */
  private async triggerAlert(rule: AlertRule, metrics: MonitoringMetrics): Promise<void> {
    const alert: Alert = {
      id: `alert-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type: rule.severity,
      category: rule.category,
      title: rule.name,
      message: rule.description,
      timestamp: Date.now(),
      resolved: false,
      metadata: {
        ruleId: rule.id,
        metrics,
      },
    }

    this.alerts.push(alert)

    // Keep only recent alerts
    if (this.alerts.length > 1000) {
      this.alerts = this.alerts.slice(-1000)
    }

    // Store in cache
    await cache.set(`alert:${alert.id}`, alert, {
      ttl: 86400, // 24 hours
      keyPrefix: 'alerts',
    })

    // Log alert
    console.log(`ALERT [${rule.severity.toUpperCase()}] ${rule.name}: ${rule.description}`)

    // In a real implementation, you would send notifications
    await this.sendNotification(alert)
  }

  /**
   * Send notification for alert
   */
  private async sendNotification(alert: Alert): Promise<void> {
    // In a real implementation, you would integrate with notification services
    // like email, Slack, PagerDuty, etc.
    
    const notification = {
      type: 'alert',
      severity: alert.type,
      category: alert.category,
      title: alert.title,
      message: alert.message,
      timestamp: new Date(alert.timestamp).toISOString(),
    }

    console.log('Notification sent:', notification)
  }

  /**
   * Get current metrics
   */
  public getCurrentMetrics(): MonitoringMetrics | null {
    return this.metrics.length > 0 ? this.metrics[this.metrics.length - 1] : null
  }

  /**
   * Get metrics history
   */
  public getMetricsHistory(limit: number = 100): MonitoringMetrics[] {
    return this.metrics.slice(-limit)
  }

  /**
   * Get active alerts
   */
  public getActiveAlerts(): Alert[] {
    return this.alerts.filter(alert => !alert.resolved)
  }

  /**
   * Get all alerts
   */
  public getAllAlerts(limit: number = 100): Alert[] {
    return this.alerts.slice(-limit)
  }

  /**
   * Resolve an alert
   */
  public async resolveAlert(alertId: string): Promise<boolean> {
    const alert = this.alerts.find(a => a.id === alertId)
    if (!alert || alert.resolved) {
      return false
    }

    alert.resolved = true
    alert.resolvedAt = Date.now()

    // Update in cache
    await cache.set(`alert:${alertId}`, alert, {
      ttl: 86400,
      keyPrefix: 'alerts',
    })

    return true
  }

  /**
   * Add custom alert rule
   */
  public addAlertRule(rule: Omit<AlertRule, 'id'>): string {
    const newRule: AlertRule = {
      ...rule,
      id: `rule-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    }

    this.alertRules.push(newRule)
    return newRule.id
  }

  /**
   * Update alert rule
   */
  public updateAlertRule(ruleId: string, updates: Partial<AlertRule>): boolean {
    const ruleIndex = this.alertRules.findIndex(r => r.id === ruleId)
    if (ruleIndex === -1) {
      return false
    }

    this.alertRules[ruleIndex] = { ...this.alertRules[ruleIndex], ...updates }
    return true
  }

  /**
   * Delete alert rule
   */
  public deleteAlertRule(ruleId: string): boolean {
    const ruleIndex = this.alertRules.findIndex(r => r.id === ruleId)
    if (ruleIndex === -1) {
      return false
    }

    this.alertRules.splice(ruleIndex, 1)
    return true
  }

  /**
   * Get alert rules
   */
  public getAlertRules(): AlertRule[] {
    return [...this.alertRules]
  }

  /**
   * Get monitoring status
   */
  public getStatus(): {
    isRunning: boolean
    metricsCount: number
    alertsCount: number
    activeAlertsCount: number
    rulesCount: number
    lastUpdate?: number
  } {
    return {
      isRunning: this.isRunning,
      metricsCount: this.metrics.length,
      alertsCount: this.alerts.length,
      activeAlertsCount: this.alerts.filter(a => !a.resolved).length,
      rulesCount: this.alertRules.length,
      lastUpdate: this.metrics.length > 0 ? this.metrics[this.metrics.length - 1].timestamp : undefined,
    }
  }
}

// Export singleton instance
export const monitoringService = new MonitoringService()