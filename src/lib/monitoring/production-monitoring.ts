import { logger } from '../logging/production-logger'

export interface MonitoringConfig {
  analytics: {
    enabled: boolean
    provider: 'google' | 'mixpanel' | 'amplitude' | 'custom'
    trackingId?: string
    sampleRate: number
  }
  performance: {
    enabled: boolean
    sampleRate: number
    thresholds: {
      responseTime: number
      memoryUsage: number
      cpuUsage: number
    }
  }
  errorTracking: {
    enabled: boolean
    provider: 'sentry' | 'bugsnag' | 'rollbar' | 'custom'
    dsn?: string
    environment: string
    sampleRate: number
  }
  uptime: {
    enabled: boolean
    checks: {
      interval: number
      timeout: number
      endpoints: string[]
    }
  }
  business: {
    enabled: boolean
    events: string[]
    metrics: string[]
  }
}

export const defaultMonitoringConfig: MonitoringConfig = {
  analytics: {
    enabled: true,
    provider: 'google',
    trackingId: process.env.GOOGLE_ANALYTICS_ID,
    sampleRate: 1.0
  },
  performance: {
    enabled: true,
    sampleRate: 0.1, // 10% of requests
    thresholds: {
      responseTime: 1000, // 1 second
      memoryUsage: 0.9, // 90%
      cpuUsage: 0.8 // 80%
    }
  },
  errorTracking: {
    enabled: true,
    provider: 'sentry',
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV || 'production',
    sampleRate: 1.0
  },
  uptime: {
    enabled: true,
    checks: {
      interval: 60000, // 1 minute
      timeout: 10000, // 10 seconds
      endpoints: ['/api/health', '/api/database/health']
    }
  },
  business: {
    enabled: true,
    events: ['user_signup', 'user_login', 'trade_executed', 'bot_created'],
    metrics: ['active_users', 'daily_trades', 'portfolio_value', 'bot_performance']
  }
}

// Analytics tracking
export class AnalyticsTracker {
  private config: MonitoringConfig['analytics']

  constructor(config: MonitoringConfig['analytics']) {
    this.config = config
  }

  async trackEvent(event: string, properties?: Record<string, any>): Promise<void> {
    if (!this.config.enabled || Math.random() > this.config.sampleRate) {
      return
    }

    try {
      const eventData = {
        event,
        properties: {
          ...properties,
          timestamp: new Date().toISOString(),
          url: typeof window !== 'undefined' ? window.location.href : '',
          userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
          userId: globalThis.__userId
        }
      }

      switch (this.config.provider) {
        case 'google':
          await this.trackGoogleAnalytics(event, properties)
          break
        case 'mixpanel':
          await this.trackMixpanel(event, properties)
          break
        case 'amplitude':
          await this.trackAmplitude(event, properties)
          break
        case 'custom':
          await this.trackCustom(eventData)
          break
      }

      await logger.info('Analytics event tracked', eventData)
    } catch (error) {
      await logger.error('Failed to track analytics event', { event, error })
    }
  }

  private async trackGoogleAnalytics(event: string, properties?: Record<string, any>): Promise<void> {
    if (typeof window === 'undefined' || !window.gtag) {
      return
    }

    window.gtag('event', event, {
      ...properties,
      send_to: this.config.trackingId
    })
  }

  private async trackMixpanel(event: string, properties?: Record<string, any>): Promise<void> {
    if (typeof window === 'undefined' || !window.mixpanel) {
      return
    }

    window.mixpanel.track(event, properties)
  }

  private async trackAmplitude(event: string, properties?: Record<string, any>): Promise<void> {
    if (typeof window === 'undefined' || !window.amplitude) {
      return
    }

    window.amplitude.track(event, properties)
  }

  private async trackCustom(eventData: any): Promise<void> {
    // Send to custom analytics endpoint
    if (process.env.ANALYTICS_ENDPOINT) {
      await fetch(process.env.ANALYTICS_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(eventData)
      })
    }
  }

  async trackPageView(page: string, title?: string): Promise<void> {
    await this.trackEvent('page_view', { page, title })
  }

  async trackUserAction(action: string, properties?: Record<string, any>): Promise<void> {
    await this.trackEvent(`user_${action}`, properties)
  }

  async trackBusinessEvent(event: string, properties?: Record<string, any>): Promise<void> {
    await this.trackEvent(`business_${event}`, properties)
  }
}

// Performance monitoring
export class PerformanceMonitor {
  private config: MonitoringConfig['performance']
  private metrics: Map<string, number[]> = new Map()

  constructor(config: MonitoringConfig['performance']) {
    this.config = config
  }

  async trackMetric(name: string, value: number): Promise<void> {
    if (!this.config.enabled || Math.random() > this.config.sampleRate) {
      return
    }

    if (!this.metrics.has(name)) {
      this.metrics.set(name, [])
    }

    this.metrics.get(name)!.push(value)

    // Check thresholds
    if (name === 'response_time' && value > this.config.thresholds.responseTime) {
      await logger.warn('Slow response detected', { metric: name, value, threshold: this.config.thresholds.responseTime })
    }

    if (name === 'memory_usage' && value > this.config.thresholds.memoryUsage) {
      await logger.warn('High memory usage detected', { metric: name, value, threshold: this.config.thresholds.memoryUsage })
    }

    if (name === 'cpu_usage' && value > this.config.thresholds.cpuUsage) {
      await logger.warn('High CPU usage detected', { metric: name, value, threshold: this.config.thresholds.cpuUsage })
    }
  }

  async trackRequestTiming(path: string, method: string, duration: number): Promise<void> {
    await this.trackMetric('response_time', duration)
    await this.trackMetric(`response_time_${method}_${path}`, duration)
  }

  async trackMemoryUsage(): Promise<void> {
    const usage = process.memoryUsage()
    const heapUsed = usage.heapUsed / usage.heapTotal
    await this.trackMetric('memory_usage', heapUsed)
  }

  async trackCpuUsage(): Promise<void> {
    // This would require a CPU usage monitoring library
    // For now, we'll skip it
  }

  getMetrics(): Record<string, { count: number; avg: number; min: number; max: number }> {
    const result: Record<string, any> = {}
    
    for (const [name, values] of this.metrics.entries()) {
      if (values.length > 0) {
        result[name] = {
          count: values.length,
          avg: values.reduce((a, b) => a + b, 0) / values.length,
          min: Math.min(...values),
          max: Math.max(...values)
        }
      }
    }
    
    return result
  }

  resetMetrics(): void {
    this.metrics.clear()
  }
}

// Error tracking
export class ErrorTracker {
  private config: MonitoringConfig['errorTracking']

  constructor(config: MonitoringConfig['errorTracking']) {
    this.config = config
  }

  async trackError(error: Error, context?: Record<string, any>): Promise<void> {
    if (!this.config.enabled || Math.random() > this.config.sampleRate) {
      return
    }

    try {
      const errorData = {
        message: error.message,
        stack: error.stack,
        name: error.name,
        context,
        environment: this.config.environment,
        timestamp: new Date().toISOString(),
        url: typeof window !== 'undefined' ? window.location.href : '',
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
        userId: globalThis.__userId,
        requestId: globalThis.__requestId
      }

      switch (this.config.provider) {
        case 'sentry':
          await this.trackSentry(error, context)
          break
        case 'bugsnag':
          await this.trackBugsnag(error, context)
          break
        case 'rollbar':
          await this.trackRollbar(error, context)
          break
        case 'custom':
          await this.trackCustom(errorData)
          break
      }

      await logger.error('Error tracked', errorData)
    } catch (trackingError) {
      await logger.error('Failed to track error', { error: trackingError, originalError: error.message })
    }
  }

  private async trackSentry(error: Error, context?: Record<string, any>): Promise<void> {
    if (typeof window === 'undefined' || !window.Sentry) {
      return
    }

    window.Sentry.captureException(error, { extra: context })
  }

  private async trackBugsnag(error: Error, context?: Record<string, any>): Promise<void> {
    if (typeof window === 'undefined' || !window.Bugsnag) {
      return
    }

    window.Bugsnag.notify(error, { metaData: context })
  }

  private async trackRollbar(error: Error, context?: Record<string, any>): Promise<void> {
    if (typeof window === 'undefined' || !window.Rollbar) {
      return
    }

    window.Rollbar.error(error, context)
  }

  private async trackCustom(errorData: any): Promise<void> {
    if (process.env.ERROR_TRACKING_ENDPOINT) {
      await fetch(process.env.ERROR_TRACKING_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(errorData)
      })
    }
  }
}

// Uptime monitoring
export class UptimeMonitor {
  private config: MonitoringConfig['uptime']
  private intervalId: NodeJS.Timeout | null = null

  constructor(config: MonitoringConfig['uptime']) {
    this.config = config
  }

  async start(): Promise<void> {
    if (!this.config.enabled) {
      return
    }

    this.intervalId = setInterval(async () => {
      await this.performChecks()
    }, this.config.checks.interval)

    await logger.info('Uptime monitoring started')
  }

  async stop(): Promise<void> {
    if (this.intervalId) {
      clearInterval(this.intervalId)
      this.intervalId = null
    }

    await logger.info('Uptime monitoring stopped')
  }

  private async performChecks(): Promise<void> {
    const results: Record<string, { status: 'up' | 'down'; responseTime?: number; error?: string }> = {}

    for (const endpoint of this.config.checks.endpoints) {
      try {
        const startTime = Date.now()
        const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}${endpoint}`, {
          method: 'GET',
          signal: AbortSignal.timeout(this.config.checks.timeout)
        })
        const responseTime = Date.now() - startTime

        results[endpoint] = {
          status: response.ok ? 'up' : 'down',
          responseTime
        }

        if (!response.ok) {
          await logger.warn('Uptime check failed', { endpoint, status: response.status, responseTime })
        }
      } catch (error) {
        results[endpoint] = {
          status: 'down',
          error: error instanceof Error ? error.message : 'Unknown error'
        }

        await logger.error('Uptime check error', { endpoint, error })
      }
    }

    // Report results
    const downEndpoints = Object.entries(results).filter(([_, result]) => result.status === 'down')
    if (downEndpoints.length > 0) {
      await logger.error('Uptime monitoring detected issues', { results, downEndpoints })
    }
  }
}

// Business metrics
export class BusinessMetrics {
  private config: MonitoringConfig['business']

  constructor(config: MonitoringConfig['business']) {
    this.config = config
  }

  async trackEvent(event: string, properties?: Record<string, any>): Promise<void> {
    if (!this.config.enabled || !this.config.events.includes(event)) {
      return
    }

    try {
      await logger.info('Business event tracked', { event, properties })
      
      // Send to analytics
      if (globalThis.analyticsTracker) {
        await globalThis.analyticsTracker.trackBusinessEvent(event, properties)
      }
    } catch (error) {
      await logger.error('Failed to track business event', { event, error })
    }
  }

  async trackMetric(name: string, value: number, tags?: Record<string, string>): Promise<void> {
    if (!this.config.enabled || !this.config.metrics.includes(name)) {
      return
    }

    try {
      await logger.info('Business metric tracked', { name, value, tags })
      
      // Send to metrics service
      if (process.env.METRICS_ENDPOINT) {
        await fetch(process.env.METRICS_ENDPOINT, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ name, value, tags, timestamp: new Date().toISOString() })
        })
      }
    } catch (error) {
      await logger.error('Failed to track business metric', { name, value, error })
    }
  }

  async incrementCounter(name: string, value: number = 1, tags?: Record<string, string>): Promise<void> {
    await this.trackMetric(`${name}_counter`, value, tags)
  }

  async trackTiming(name: string, duration: number, tags?: Record<string, string>): Promise<void> {
    await this.trackMetric(`${name}_timing`, duration, tags)
  }
}

// Main monitoring service
export class MonitoringService {
  private analytics: AnalyticsTracker
  private performance: PerformanceMonitor
  private errorTracker: ErrorTracker
  private uptime: UptimeMonitor
  private business: BusinessMetrics

  constructor(config: MonitoringConfig = defaultMonitoringConfig) {
    this.analytics = new AnalyticsTracker(config.analytics)
    this.performance = new PerformanceMonitor(config.performance)
    this.errorTracker = new ErrorTracker(config.errorTracking)
    this.uptime = new UptimeMonitor(config.uptime)
    this.business = new BusinessMetrics(config.business)
  }

  async start(): Promise<void> {
    await this.uptime.start()
    await logger.info('Monitoring service started')
  }

  async stop(): Promise<void> {
    await this.uptime.stop()
    await logger.info('Monitoring service stopped')
  }

  getAnalytics(): AnalyticsTracker {
    return this.analytics
  }

  getPerformance(): PerformanceMonitor {
    return this.performance
  }

  getErrorTracker(): ErrorTracker {
    return this.errorTracker
  }

  getBusinessMetrics(): BusinessMetrics {
    return this.business
  }

  async getHealthStatus(): Promise<{
    status: 'healthy' | 'unhealthy'
    services: Record<string, 'up' | 'down'>
    metrics: Record<string, any>
  }> {
    const services: Record<string, 'up' | 'down'> = {
      analytics: this.analytics.config.enabled ? 'up' : 'down',
      performance: this.performance.config.enabled ? 'up' : 'down',
      errorTracking: this.errorTracker.config.enabled ? 'up' : 'down',
      uptime: this.uptime.config.enabled ? 'up' : 'down',
      business: this.business.config.enabled ? 'up' : 'down'
    }

    const healthy = Object.values(services).every(status => status === 'up')

    return {
      status: healthy ? 'healthy' : 'unhealthy',
      services,
      metrics: this.performance.getMetrics()
    }
  }
}

// Export default instance
export const monitoringService = new MonitoringService()

// Global access
declare global {
  // eslint-disable-next-line no-var
  var analyticsTracker: AnalyticsTracker | undefined
  // eslint-disable-next-line no-var
  var performanceMonitor: PerformanceMonitor | undefined
  // eslint-disable-next-line no-var
  var errorTracker: ErrorTracker | undefined
  // eslint-disable-next-line no-var
  var businessMetrics: BusinessMetrics | undefined
}

// Initialize global instances
if (typeof global !== 'undefined') {
  global.analyticsTracker = monitoringService.getAnalytics()
  global.performanceMonitor = monitoringService.getPerformance()
  global.errorTracker = monitoringService.getErrorTracker()
  global.businessMetrics = monitoringService.getBusinessMetrics()
}