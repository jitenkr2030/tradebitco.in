"use client"

import { useEffect, useState } from 'react'

interface MobileAnalyticsEvent {
  event: string
  properties?: Record<string, any>
  timestamp: string
  sessionId: string
  userId?: string
  deviceInfo: {
    platform: string
    userAgent: string
    model: string
    osVersion: string
    screenResolution: string
    isOnline: boolean
    isStandalone: boolean
    connectionType?: string
    batteryLevel?: number
  }
}

interface MobileAnalyticsProps {
  userId?: string
  enableDebug?: boolean
}

export default function MobileAnalytics({ userId, enableDebug = false }: MobileAnalyticsProps) {
  const [sessionId, setSessionId] = useState<string>('')
  const [isOnline, setIsOnline] = useState(true)
  const [connectionType, setConnectionType] = useState<string>('unknown')
  const [batteryLevel, setBatteryLevel] = useState<number | null>(null)
  const [isStandalone, setIsStandalone] = useState(false)
  const [events, setEvents] = useState<MobileAnalyticsEvent[]>([])
  const [isInitialized, setIsInitialized] = useState(false)

  useEffect(() => {
    initializeAnalytics()
    
    // Set up event listeners
    setupEventListeners()
    
    // Clean up on unmount
    return () => {
      cleanupEventListeners()
      endSession()
    }
  }, [])

  const initializeAnalytics = () => {
    // Generate session ID
    const newSessionId = generateSessionId()
    setSessionId(newSessionId)
    
    // Check device capabilities
    checkDeviceCapabilities()
    
    // Track initial session start
    trackEvent('session_start', {
      referrer: document.referrer,
      landing_page: window.location.pathname,
      screen_width: window.screen.width,
      screen_height: window.screen.height,
      viewport_width: window.innerWidth,
      viewport_height: window.innerHeight,
    })
    
    setIsInitialized(true)
    
    if (enableDebug) {
      console.log('Mobile Analytics initialized:', { sessionId: newSessionId })
    }
  }

  const setupEventListeners = () => {
    // Online/offline status
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    
    // Connection type changes
    if ('connection' in navigator) {
      const connection = (navigator as any).connection
      connection.addEventListener('change', handleConnectionChange)
      setConnectionType(connection.effectiveType || 'unknown')
    }
    
    // Battery level changes
    if ('getBattery' in navigator) {
      (navigator as any).getBattery().then((battery: any) => {
        setBatteryLevel(battery.level)
        battery.addEventListener('levelchange', handleBatteryChange)
      })
    }
    
    // Page visibility changes
    document.addEventListener('visibilitychange', handleVisibilityChange)
    
    // Page unload
    window.addEventListener('beforeunload', handleBeforeUnload)
    
    // Custom events for PWA
    window.addEventListener('appinstalled', handleAppInstalled)
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    
    // Screen orientation changes
    window.addEventListener('orientationchange', handleOrientationChange)
    window.addEventListener('resize', handleResize)
  }

  const cleanupEventListeners = () => {
    window.removeEventListener('online', handleOnline)
    window.removeEventListener('offline', handleOffline)
    document.removeEventListener('visibilitychange', handleVisibilityChange)
    window.removeEventListener('beforeunload', handleBeforeUnload)
    window.removeEventListener('appinstalled', handleAppInstalled)
    window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.removeEventListener('orientationchange', handleOrientationChange)
    window.removeEventListener('resize', handleResize)
  }

  const checkDeviceCapabilities = () => {
    // Check if running as PWA
    setIsStandalone(
      window.matchMedia('(display-mode: standalone)').matches ||
      ('standalone' in navigator && (navigator as any).standalone)
    )
    
    // Track device info
    trackEvent('device_info', {
      platform: getPlatform(),
      userAgent: navigator.userAgent,
      model: getDeviceModel(),
      osVersion: getOSVersion(),
      screenResolution: `${window.screen.width}x${window.screen.height}`,
      pixelRatio: window.devicePixelRatio,
      touch_support: 'ontouchstart' in window,
      webgl_support: !!document.createElement('canvas').getContext('webgl'),
      web_worker_support: typeof Worker !== 'undefined',
      service_worker_support: 'serviceWorker' in navigator,
      indexeddb_support: 'indexedDB' in window,
      local_storage_support: typeof localStorage !== 'undefined',
      session_storage_support: typeof sessionStorage !== 'undefined',
    })
  }

  const generateSessionId = () => {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  const getPlatform = () => {
    const userAgent = navigator.userAgent
    
    if (/iPad|iPhone|iPod/.test(userAgent)) return 'iOS'
    if (/Android/.test(userAgent)) return 'Android'
    if (/Windows/.test(userAgent)) return 'Windows'
    if (/Macintosh/.test(userAgent)) return 'macOS'
    if (/Linux/.test(userAgent)) return 'Linux'
    
    return 'Unknown'
  }

  const getDeviceModel = () => {
    const userAgent = navigator.userAgent
    
    // iOS devices
    if (/iPad/.test(userAgent)) return 'iPad'
    if (/iPhone/.test(userAgent)) return 'iPhone'
    if (/iPod/.test(userAgent)) return 'iPod'
    
    // Android devices
    if (/Android/.test(userAgent)) {
      const match = userAgent.match(/Android.*?;\s*([^)]+)\s*Build/)
      return match ? match[1] : 'Android Device'
    }
    
    return 'Unknown'
  }

  const getOSVersion = () => {
    const userAgent = navigator.userAgent
    
    // iOS
    if (/iPad|iPhone|iPod/.test(userAgent)) {
      const match = userAgent.match(/OS (\d+)_(\d+)_?(\d+)?/)
      if (match) {
        return `${match[1]}.${match[2]}.${match[3] || '0'}`
      }
    }
    
    // Android
    if (/Android/.test(userAgent)) {
      const match = userAgent.match(/Android (\d+)\.(\d+)(?:\.(\d+))?/)
      if (match) {
        return `${match[1]}.${match[2]}.${match[3] || '0'}`
      }
    }
    
    return 'Unknown'
  }

  const trackEvent = (event: string, properties?: Record<string, any>) => {
    const analyticsEvent: MobileAnalyticsEvent = {
      event,
      properties,
      timestamp: new Date().toISOString(),
      sessionId,
      userId,
      deviceInfo: {
        platform: getPlatform(),
        userAgent: navigator.userAgent,
        model: getDeviceModel(),
        osVersion: getOSVersion(),
        screenResolution: `${window.screen.width}x${window.screen.height}`,
        isOnline: navigator.onLine,
        isStandalone,
        connectionType,
        batteryLevel: batteryLevel || undefined,
      }
    }
    
    // Add to local events array
    setEvents(prev => [...prev, analyticsEvent])
    
    // Store in localStorage for persistence
    storeEvent(analyticsEvent)
    
    // Send to server (with batching)
    sendEventToServer(analyticsEvent)
    
    if (enableDebug) {
      console.log('Analytics Event:', analyticsEvent)
    }
  }

  const storeEvent = (event: MobileAnalyticsEvent) => {
    try {
      const storedEvents = JSON.parse(localStorage.getItem('mobileAnalyticsEvents') || '[]')
      storedEvents.push(event)
      
      // Keep only last 100 events locally
      if (storedEvents.length > 100) {
        storedEvents.splice(0, storedEvents.length - 100)
      }
      
      localStorage.setItem('mobileAnalyticsEvents', JSON.stringify(storedEvents))
    } catch (error) {
      console.error('Failed to store analytics event:', error)
    }
  }

  const sendEventToServer = async (event: MobileAnalyticsEvent) => {
    try {
      // Add to batch queue
      const batch = getEventBatch()
      batch.push(event)
      
      // Send batch if it has 10 events or more
      if (batch.length >= 10) {
        await sendBatchToServer(batch)
        clearEventBatch()
      } else {
        saveEventBatch(batch)
      }
    } catch (error) {
      console.error('Failed to send analytics event:', error)
    }
  }

  const getEventBatch = (): MobileAnalyticsEvent[] => {
    try {
      return JSON.parse(localStorage.getItem('analyticsEventBatch') || '[]')
    } catch (error) {
      return []
    }
  }

  const saveEventBatch = (batch: MobileAnalyticsEvent[]) => {
    try {
      localStorage.setItem('analyticsEventBatch', JSON.stringify(batch))
    } catch (error) {
      console.error('Failed to save event batch:', error)
    }
  }

  const clearEventBatch = () => {
    localStorage.removeItem('analyticsEventBatch')
  }

  const sendBatchToServer = async (batch: MobileAnalyticsEvent[]) => {
    try {
      const response = await fetch('/api/analytics/mobile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ events: batch }),
      })
      
      if (!response.ok) {
        throw new Error('Failed to send analytics batch')
      }
      
      if (enableDebug) {
        console.log(`Sent ${batch.length} analytics events to server`)
      }
    } catch (error) {
      console.error('Failed to send analytics batch:', error)
      // Keep batch for retry
      saveEventBatch(batch)
    }
  }

  // Event handlers
  const handleOnline = () => {
    setIsOnline(true)
    trackEvent('connection_change', { status: 'online' })
    
    // Send any pending events
    const batch = getEventBatch()
    if (batch.length > 0) {
      sendBatchToServer(batch)
      clearEventBatch()
    }
  }

  const handleOffline = () => {
    setIsOnline(false)
    trackEvent('connection_change', { status: 'offline' })
  }

  const handleConnectionChange = () => {
    const connection = (navigator as any).connection
    setConnectionType(connection.effectiveType || 'unknown')
    trackEvent('connection_type_change', { 
      effectiveType: connection.effectiveType,
      downlink: connection.downlink,
      rtt: connection.rtt,
      saveData: connection.saveData,
    })
  }

  const handleBatteryChange = (event: any) => {
    const level = event.target.level
    setBatteryLevel(level)
    trackEvent('battery_change', { level })
  }

  const handleVisibilityChange = () => {
    const isVisible = !document.hidden
    trackEvent('visibility_change', { visible: isVisible })
  }

  const handleBeforeUnload = () => {
    trackEvent('session_end', {
      session_duration: Date.now() - parseInt(sessionId.split('_')[1]),
      page_views: events.filter(e => e.event === 'page_view').length,
    })
    
    // Send any remaining events
    const batch = getEventBatch()
    if (batch.length > 0) {
      // Use sendBeacon for reliable delivery
      const data = JSON.stringify({ events: batch })
      navigator.sendBeacon('/api/analytics/mobile', data)
    }
  }

  const handleAppInstalled = () => {
    trackEvent('pwa_installed', {
      timestamp: Date.now(),
    })
  }

  const handleBeforeInstallPrompt = (event: any) => {
    trackEvent('pwa_install_prompt', {
      platforms: event.platforms,
    })
  }

  const handleOrientationChange = () => {
    const orientation = window.orientation || 0
    trackEvent('orientation_change', { orientation })
  }

  const handleResize = () => {
    trackEvent('screen_resize', {
      width: window.innerWidth,
      height: window.innerHeight,
    })
  }

  const endSession = () => {
    if (sessionId) {
      trackEvent('session_end', {
        session_duration: Date.now() - parseInt(sessionId.split('_')[1]),
        page_views: events.filter(e => e.event === 'page_view').length,
        events_count: events.length,
      })
    }
  }

  // Public methods for tracking custom events
  const trackPageView = (page: string, title?: string) => {
    trackEvent('page_view', {
      page,
      title,
      url: window.location.href,
    })
  }

  const trackUserAction = (action: string, properties?: Record<string, any>) => {
    trackEvent('user_action', {
      action,
      ...properties,
    })
  }

  const trackError = (error: string, stack?: string, component?: string) => {
    trackEvent('error', {
      error,
      stack,
      component,
      url: window.location.href,
    })
  }

  const trackPerformance = (metric: string, value: number, properties?: Record<string, any>) => {
    trackEvent('performance', {
      metric,
      value,
      ...properties,
    })
  }

  // Expose tracking methods to window for debugging
  useEffect(() => {
    if (typeof window !== 'undefined' && enableDebug) {
      (window as any).mobileAnalytics = {
        trackEvent,
        trackPageView,
        trackUserAction,
        trackError,
        trackPerformance,
        events,
        sessionId,
        isOnline,
        connectionType,
        batteryLevel: batteryLevel || undefined,
        isStandalone,
      }
    }
  }, [events, sessionId, isOnline, connectionType, batteryLevel, isStandalone])

  // This component doesn't render anything visible
  return null
}

// Hook for using analytics in components
export function useMobileAnalytics() {
  const trackEvent = (event: string, properties?: Record<string, any>) => {
    if (typeof window !== 'undefined' && (window as any).mobileAnalytics) {
      (window as any).mobileAnalytics.trackEvent(event, properties)
    }
  }

  const trackPageView = (page: string, title?: string) => {
    if (typeof window !== 'undefined' && (window as any).mobileAnalytics) {
      (window as any).mobileAnalytics.trackPageView(page, title)
    }
  }

  const trackUserAction = (action: string, properties?: Record<string, any>) => {
    if (typeof window !== 'undefined' && (window as any).mobileAnalytics) {
      (window as any).mobileAnalytics.trackUserAction(action, properties)
    }
  }

  const trackError = (error: string, stack?: string, component?: string) => {
    if (typeof window !== 'undefined' && (window as any).mobileAnalytics) {
      (window as any).mobileAnalytics.trackError(error, stack, component)
    }
  }

  const trackPerformance = (metric: string, value: number, properties?: Record<string, any>) => {
    if (typeof window !== 'undefined' && (window as any).mobileAnalytics) {
      (window as any).mobileAnalytics.trackPerformance(metric, value, properties)
    }
  }

  return {
    trackEvent,
    trackPageView,
    trackUserAction,
    trackError,
    trackPerformance,
  }
}