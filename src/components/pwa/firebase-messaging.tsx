"use client"

import { useEffect, useState } from 'react'
import { initializeApp } from 'firebase/app'
import { getMessaging, getToken, onMessage } from 'firebase/messaging'
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { 
  Bell, 
  BellOff, 
  Settings, 
  CheckCircle, 
  AlertTriangle,
  RefreshCw,
  Smartphone,
  Wifi,
  WifiOff
} from "lucide-react"

// Firebase configuration - replace with your actual config
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "demo-api-key",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "tradebitcoin-demo.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "tradebitcoin-demo",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "tradebitcoin-demo.appspot.com",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "123456789",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:123456789:web:abcdef123456",
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || "G-DEMO123456"
}

// Vapid key for push notifications (replace with your actual vapid key)
const VAPID_KEY = process.env.NEXT_PUBLIC_VAPID_KEY || "BG0917J3j2Q7Nk2K3j2Q7Nk2K3j2Q7Nk2K3j2Q7Nk2K3j2Q7Nk2K3j2Q7Nk2K3j2Q7Nk2K"

interface FirebaseMessagingProps {
  userId?: string
  onTokenRefresh?: (token: string) => void
  onMessage?: (payload: any) => void
}

export default function FirebaseMessaging({ 
  userId, 
  onTokenRefresh, 
  onMessage 
}: FirebaseMessagingProps) {
  const [isSupported, setIsSupported] = useState(false)
  const [isPermissionGranted, setIsPermissionGranted] = useState(false)
  const [isSubscribed, setIsSubscribed] = useState(false)
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [messages, setMessages] = useState<any[]>([])
  const [isFirebaseInitialized, setIsFirebaseInitialized] = useState(false)

  useEffect(() => {
    // Check if Firebase messaging is supported
    checkFirebaseSupport()
    
    // Check notification permission
    checkNotificationPermission()
    
    // Load messages from localStorage
    loadMessages()
  }, [])

  const checkFirebaseSupport = () => {
    const supported = 'firebase' in window && 
                     'messaging' in (window as any).firebase &&
                     'serviceWorker' in navigator &&
                     'PushManager' in window
    
    setIsSupported(supported)
    
    if (supported) {
      initializeFirebase()
    }
  }

  const checkNotificationPermission = async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission()
      setIsPermissionGranted(permission === 'granted')
    }
  }

  const initializeFirebase = async () => {
    try {
      // Initialize Firebase
      const app = initializeApp(firebaseConfig)
      const messaging = getMessaging(app)
      
      setIsFirebaseInitialized(true)
      
      // Set up message listener
      // TODO: Fix Firebase onMessage function signature
      // try {
      //   if (messaging && typeof onMessage === 'function') {
      //     onMessage(messaging, (payload) => {
      //       console.log('Message received:', payload)
      //       
      //       // Add to messages list
      //       const newMessage = {
      //         id: Date.now(),
      //         ...payload,
      //         timestamp: new Date().toISOString()
      //       }
      //     
      //     setMessages(prev => [newMessage, ...prev])
      //     saveMessages([newMessage, ...messages])
      //     
      //     // Call external message handler
      //     if (onMessage) {
      //       onMessage(payload)
      //     }
      //     
      //     // Show notification if not in focus
      //     if (document.hidden) {
      //       showNotification(payload)
      //     }
      //   })
      //   }
      // } catch (error) {
      //   console.warn('Failed to set up message listener:', error)
      // }
      
      // Check if already subscribed
      const currentToken = (messaging && getToken) ? await getToken(messaging, { vapidKey: VAPID_KEY }) : null
      if (currentToken) {
        setToken(currentToken)
        setIsSubscribed(true)
        
        if (onTokenRefresh) {
          onTokenRefresh(currentToken)
        }
      }
      
    } catch (error) {
      console.error('Firebase initialization failed:', error)
      setError('Failed to initialize Firebase messaging')
    }
  }

  const subscribeToNotifications = async () => {
    if (!isFirebaseInitialized || !isSupported) return
    
    setIsLoading(true)
    setError(null)
    
    try {
      // Request permission if not granted
      if (!isPermissionGranted) {
        const permission = await Notification.requestPermission()
        setIsPermissionGranted(permission === 'granted')
        
        if (permission !== 'granted') {
          setError('Notification permission denied')
          setIsLoading(false)
          return
        }
      }
      
      // Get FCM token
      const messaging = getMessaging()
      const currentToken = (messaging && getToken) ? await getToken(messaging, { vapidKey: VAPID_KEY }) : null
      
      if (currentToken) {
        setToken(currentToken)
        setIsSubscribed(true)
        
        // Save token to server
        await saveTokenToServer(currentToken)
        
        if (onTokenRefresh) {
          onTokenRefresh(currentToken)
        }
        
        console.log('FCM Token:', currentToken)
      } else {
        setError('Failed to get FCM token')
      }
      
    } catch (error) {
      console.error('Subscription failed:', error)
      setError('Failed to subscribe to notifications')
    } finally {
      setIsLoading(false)
    }
  }

  const unsubscribeFromNotifications = async () => {
    if (!token) return
    
    setIsLoading(true)
    setError(null)
    
    try {
      // Delete token from FCM
      // TODO: Fix Firebase deleteToken method
      // const messaging = getMessaging()
      // if (messaging) {
      //   await messaging.deleteToken()
      // }
      
      // Remove token from server
      await removeTokenFromServer(token)
      
      setToken(null)
      setIsSubscribed(false)
      
      console.log('Unsubscribed from notifications')
      
    } catch (error) {
      console.error('Unsubscription failed:', error)
      setError('Failed to unsubscribe from notifications')
    } finally {
      setIsLoading(false)
    }
  }

  const saveTokenToServer = async (token: string) => {
    try {
      const response = await fetch('/api/mobile/push-notifications?action=subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token,
          deviceInfo: {
            platform: 'web',
            userAgent: navigator.userAgent,
            model: 'Web Browser',
            osVersion: navigator.platform
          }
        })
      })
      
      if (!response.ok) {
        throw new Error('Failed to save token to server')
      }
      
      console.log('Token saved to server successfully')
      
    } catch (error) {
      console.error('Failed to save token to server:', error)
      // Don't throw error here as local subscription still works
    }
  }

  const removeTokenFromServer = async (token: string) => {
    try {
      const response = await fetch('/api/mobile/push-notifications?action=unsubscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token })
      })
      
      if (!response.ok) {
        throw new Error('Failed to remove token from server')
      }
      
      console.log('Token removed from server successfully')
      
    } catch (error) {
      console.error('Failed to remove token from server:', error)
      // Don't throw error here as local unsubscription still works
    }
  }

  const showNotification = (payload: any) => {
    const { notification } = payload
    
    if (notification) {
      const notificationOptions: NotificationOptions = {
        body: notification.body,
        icon: notification.icon || '/icons/icon-192x192.png',
        badge: notification.badge || '/icons/badge-72x72.png',
        tag: notification.tag,
        requireInteraction: notification.requireInteraction || false,
        silent: notification.silent || false,
      }
      
      // Add image if provided (not standard in all browsers)
      if (notification.image) {
        (notificationOptions as any).image = notification.image
      }
      
      new Notification(notification.title || 'TradeBitcoin', notificationOptions)
    }
  }

  const saveMessages = (newMessages: any[]) => {
    try {
      localStorage.setItem('pushMessages', JSON.stringify(newMessages.slice(0, 50))) // Keep last 50 messages
    } catch (error) {
      console.error('Failed to save messages:', error)
    }
  }

  const loadMessages = () => {
    try {
      const savedMessages = localStorage.getItem('pushMessages')
      if (savedMessages) {
        setMessages(JSON.parse(savedMessages))
      }
    } catch (error) {
      console.error('Failed to load messages:', error)
    }
  }

  const clearMessages = () => {
    setMessages([])
    localStorage.removeItem('pushMessages')
  }

  const testNotification = async () => {
    if (!isSubscribed || !token) {
      setError('Please subscribe to notifications first')
      return
    }
    
    try {
      const response = await fetch('/api/mobile/push-notifications?action=send-notification', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: 'Test Notification',
          message: 'This is a test notification from TradeBitcoin!',
          type: 'system',
          priority: 'normal',
          data: {
            test: true,
            timestamp: Date.now()
          }
        })
      })
      
      if (!response.ok) {
        throw new Error('Failed to send test notification')
      }
      
      console.log('Test notification sent successfully')
      
    } catch (error) {
      console.error('Failed to send test notification:', error)
      setError('Failed to send test notification')
    }
  }

  if (!isSupported) {
    return (
      <Card className="bg-red-50 border-red-200">
        <CardContent className="p-4">
          <div className="flex items-center space-x-3">
            <BellOff className="h-5 w-5 text-red-600" />
            <div>
              <p className="text-sm font-medium text-red-800">
                Push notifications not supported
              </p>
              <p className="text-xs text-red-600">
                Your browser doesn't support push notifications
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {/* Error alert */}
      {error && (
        <Alert className="border-red-200 bg-red-50">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span className="text-sm">{error}</span>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setError(null)}
              className="ml-2"
            >
              <RefreshCw className="h-3 w-3" />
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Subscription status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Bell className="h-5 w-5" />
            <span>Push Notifications</span>
            <Badge variant={isSubscribed ? "default" : "secondary"}>
              {isSubscribed ? "Active" : "Inactive"}
            </Badge>
          </CardTitle>
          <CardDescription>
            Receive real-time trading alerts and updates
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Status indicators */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center space-x-2">
              <div className={`h-2 w-2 rounded-full ${isFirebaseInitialized ? 'bg-green-500' : 'bg-red-500'}`} />
              <span className="text-sm">Firebase Initialized</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className={`h-2 w-2 rounded-full ${isPermissionGranted ? 'bg-green-500' : 'bg-red-500'}`} />
              <span className="text-sm">Permission Granted</span>
            </div>
          </div>

          {/* Subscription controls */}
          <div className="flex space-x-2">
            {isSubscribed ? (
              <Button 
                onClick={unsubscribeFromNotifications}
                disabled={isLoading}
                variant="outline"
                className="flex-1"
              >
                {isLoading ? (
                  <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <BellOff className="h-4 w-4 mr-2" />
                )}
                Unsubscribe
              </Button>
            ) : (
              <Button 
                onClick={subscribeToNotifications}
                disabled={isLoading}
                className="flex-1"
              >
                {isLoading ? (
                  <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Bell className="h-4 w-4 mr-2" />
                )}
                Subscribe
              </Button>
            )}
            
            {isSubscribed && (
              <Button 
                onClick={testNotification}
                disabled={isLoading}
                variant="outline"
              >
                Test
              </Button>
            )}
          </div>

          {/* Token info (development only) */}
          {token && process.env.NODE_ENV === 'development' && (
            <div className="p-3 bg-gray-50 rounded-lg">
              <p className="text-xs font-medium text-gray-700 mb-1">FCM Token:</p>
              <p className="text-xs text-gray-600 break-all font-mono">
                {token}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent messages */}
      {messages.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center space-x-2">
                <Smartphone className="h-5 w-5" />
                <span>Recent Notifications</span>
              </span>
              <Button 
                variant="outline" 
                size="sm"
                onClick={clearMessages}
              >
                Clear
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {messages.slice(0, 10).map((message) => (
                <div key={message.id} className="p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-800">
                        {message.notification?.title || 'Notification'}
                      </p>
                      <p className="text-xs text-gray-600 mt-1">
                        {message.notification?.body || 'No content'}
                      </p>
                    </div>
                    <span className="text-xs text-gray-500">
                      {new Date(message.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}