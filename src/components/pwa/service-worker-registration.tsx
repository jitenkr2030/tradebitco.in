"use client"

import { useEffect, useState } from 'react'

interface ServiceWorkerRegistrationProps {
  children?: React.ReactNode
}

export default function ServiceWorkerRegistration({ children }: ServiceWorkerRegistrationProps) {
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null)
  const [isSupported, setIsSupported] = useState(false)
  const [isRegistered, setIsRegistered] = useState(false)
  const [updateAvailable, setUpdateAvailable] = useState(false)
  const [isUpdating, setIsUpdating] = useState(false)

  useEffect(() => {
    // Check if service workers are supported
    if ('serviceWorker' in navigator) {
      setIsSupported(true)
      
      // Register service worker
      registerServiceWorker()
      
      // Check for updates periodically
      const updateInterval = setInterval(checkForUpdates, 60 * 60 * 1000) // Check every hour
      
      // Listen for controller changes
      navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange)
      
      return () => {
        clearInterval(updateInterval)
        navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange)
      }
    }
  }, [])

  const registerServiceWorker = async () => {
    try {
      const reg = await navigator.serviceWorker.register('/sw.js', {
        scope: '/'
      })
      
      setRegistration(reg)
      setIsRegistered(true)
      
      console.log('Service Worker registered successfully:', reg)
      
      // Check for updates immediately after registration
      await checkForUpdates()
      
    } catch (error) {
      console.error('Service Worker registration failed:', error)
    }
  }

  const checkForUpdates = async () => {
    if (!registration) return
    
    try {
      await registration.update()
      
      // Listen for update found event
      registration.addEventListener('updatefound', () => {
        const installingWorker = registration.installing
        
        if (installingWorker) {
          installingWorker.addEventListener('statechange', () => {
            if (installingWorker.state === 'installed' && navigator.serviceWorker.controller) {
              // New version available
              setUpdateAvailable(true)
            }
          })
        }
      })
      
    } catch (error) {
      console.error('Failed to check for service worker updates:', error)
    }
  }

  const handleControllerChange = () => {
    // New service worker has taken control
    console.log('New service worker is now controlling the page')
    window.location.reload()
  }

  const handleUpdate = async () => {
    if (!registration) return
    
    setIsUpdating(true)
    
    try {
      // Send message to skip waiting
      if (registration.waiting) {
        registration.waiting.postMessage({ type: 'SKIP_WAITING' })
      }
      
      // Wait for controller change (handled by event listener)
      
    } catch (error) {
      console.error('Failed to update service worker:', error)
      setIsUpdating(false)
    }
  }

  const unregisterServiceWorker = async () => {
    if (!registration) return
    
    try {
      await registration.unregister()
      setRegistration(null)
      setIsRegistered(false)
      setUpdateAvailable(false)
      
      console.log('Service Worker unregistered successfully')
      
    } catch (error) {
      console.error('Failed to unregister service worker:', error)
    }
  }

  const clearCache = async () => {
    if (!registration) return
    
    try {
      // Send message to clear cache
      if (registration.active) {
        registration.active.postMessage({ type: 'CLEAR_CACHE' })
      }
      
      // Also clear caches manually
      const cacheNames = await caches.keys()
      await Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName.startsWith('tradebitcoin-')) {
            return caches.delete(cacheName)
          }
        })
      )
      
      console.log('Cache cleared successfully')
      
    } catch (error) {
      console.error('Failed to clear cache:', error)
    }
  }

  // Only show debug UI in development AND when explicitly enabled via localStorage
  const [showDebugUI, setShowDebugUI] = useState(false)
  
  useEffect(() => {
    // Check if debug UI should be shown
    const debugEnabled = localStorage.getItem('debugSW') === 'true'
    setShowDebugUI(debugEnabled)
    
    // Add keyboard shortcut to toggle debug UI (Ctrl+Shift+D)
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'D') {
        e.preventDefault()
        const newState = !showDebugUI
        setShowDebugUI(newState)
        localStorage.setItem('debugSW', newState.toString())
        console.log(`Service Worker debug UI ${newState ? 'enabled' : 'disabled'}`)
      }
    }
    
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [showDebugUI])

  // Expose service worker functions to window for debugging
  useEffect(() => {
    if (typeof window !== 'undefined') {
      ;(window as any).tradeBitcoinSW = {
        registration,
        isRegistered,
        updateAvailable,
        checkForUpdates,
        handleUpdate,
        unregisterServiceWorker,
        clearCache,
        showDebugUI,
        toggleDebugUI: () => {
          const newState = !showDebugUI
          setShowDebugUI(newState)
          localStorage.setItem('debugSW', newState.toString())
        }
      }
    }
  }, [registration, isRegistered, updateAvailable, showDebugUI])

  if (!isSupported) {
    return (
      <div className="text-sm text-gray-600">
        Service Workers are not supported in this browser.
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Update available notification */}
      {updateAvailable && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-medium text-blue-800">
                Update Available
              </h4>
              <p className="text-xs text-blue-600">
                A new version of TradeBitcoin is available.
              </p>
            </div>
            <div className="flex space-x-2">
              <button
                onClick={handleUpdate}
                disabled={isUpdating}
                className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
              >
                {isUpdating ? 'Updating...' : 'Update Now'}
              </button>
              <button
                onClick={() => setUpdateAvailable(false)}
                className="px-3 py-1 text-xs text-blue-600 hover:text-blue-800"
              >
                Later
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Service worker status - only when debug UI is enabled */}
      {showDebugUI && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <h4 className="text-sm font-medium text-gray-800 mb-2">
            Service Worker Status
          </h4>
          <div className="space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-gray-600">Registered:</span>
              <span className={isRegistered ? 'text-green-600' : 'text-red-600'}>
                {isRegistered ? 'Yes' : 'No'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Update Available:</span>
              <span className={updateAvailable ? 'text-blue-600' : 'text-gray-600'}>
                {updateAvailable ? 'Yes' : 'No'}
              </span>
            </div>
            {registration && (
              <div className="flex justify-between">
                <span className="text-gray-600">Scope:</span>
                <span className="text-gray-800">{registration.scope}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Debug controls - only when debug UI is enabled */}
      {showDebugUI && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <h4 className="text-sm font-medium text-yellow-800 mb-2">
            Debug Controls
          </h4>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={checkForUpdates}
              className="px-3 py-1 text-xs bg-yellow-600 text-white rounded hover:bg-yellow-700"
            >
              Check Updates
            </button>
            <button
              onClick={clearCache}
              className="px-3 py-1 text-xs bg-yellow-600 text-white rounded hover:bg-yellow-700"
            >
              Clear Cache
            </button>
            <button
              onClick={unregisterServiceWorker}
              className="px-3 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700"
            >
              Unregister SW
            </button>
          </div>
        </div>
      )}

      {children}
    </div>
  )
}