"use client"

import { useState, useEffect } from 'react'
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { 
  Smartphone, 
  Download, 
  X, 
  CheckCircle, 
  Info,
  RefreshCw,
  Settings,
  Wifi,
  WifiOff,
  Star,
  ArrowRight
} from "lucide-react"

interface PWAInstallPromptProps {
  className?: string
}

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[]
  prompt(): Promise<void>
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed'
    platform: string
  }>
}

export default function PWAInstallPrompt({ className }: PWAInstallPromptProps) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isInstallable, setIsInstallable] = useState(false)
  const [isInstalled, setIsInstalled] = useState(false)
  const [isIOS, setIsIOS] = useState(false)
  const [isStandalone, setIsStandalone] = useState(false)
  const [showInstallPrompt, setShowInstallPrompt] = useState(false)
  const [showOfflineAlert, setShowOfflineAlert] = useState(false)
  const [isOnline, setIsOnline] = useState(true)

  useEffect(() => {
    // Check if app is already installed
    checkInstallStatus()
    
    // Check online status
    updateOnlineStatus()
    window.addEventListener('online', updateOnlineStatus)
    window.addEventListener('offline', updateOnlineStatus)
    
    // Listen for beforeinstallprompt event
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    
    // Listen for appinstalled event
    window.addEventListener('appinstalled', handleAppInstalled)
    
    // Check for iOS
    const isIOSDevice = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream
    setIsIOS(isIOSDevice)
    
    // Check if running in standalone mode
    setIsStandalone(window.matchMedia('(display-mode: standalone)').matches)
    
    // Show install prompt after a delay for new users
    const timer = setTimeout(() => {
      if (!isInstalled && !isStandalone && (isInstallable || isIOSDevice)) {
        setShowInstallPrompt(true)
      }
    }, 10000) // Show after 10 seconds
    
    return () => {
      window.removeEventListener('online', updateOnlineStatus)
      window.removeEventListener('offline', updateOnlineStatus)
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
      clearTimeout(timer)
    }
  }, [isInstalled, isStandalone, isInstallable])

  const checkInstallStatus = () => {
    // Check if app is installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true)
      setIsStandalone(true)
    }
    
    // Check for iOS Safari
    const isIOSDevice = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream
    if (isIOSDevice && !(navigator as any).standalone) {
      setIsInstallable(true)
    }
  }

  const updateOnlineStatus = () => {
    setIsOnline(navigator.onLine)
    if (!navigator.onLine) {
      setShowOfflineAlert(true)
    } else {
      setShowOfflineAlert(false)
    }
  }

  const handleBeforeInstallPrompt = (e: Event) => {
    e.preventDefault()
    const prompt = e as BeforeInstallPromptEvent
    setDeferredPrompt(prompt)
    setIsInstallable(true)
  }

  const handleAppInstalled = () => {
    setIsInstalled(true)
    setIsInstallable(false)
    setDeferredPrompt(null)
    setShowInstallPrompt(false)
    
    // Show success message
    setTimeout(() => {
      alert('TradeBitcoin has been installed successfully!')
    }, 500)
  }

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt()
        const { outcome } = await deferredPrompt.userChoice
        
        if (outcome === 'accepted') {
          setIsInstalled(true)
          setIsInstallable(false)
        }
        
        setDeferredPrompt(null)
        setShowInstallPrompt(false)
      } catch (error) {
        console.error('Error installing PWA:', error)
      }
    }
  }

  const handleIOSInstall = () => {
    // Show instructions for iOS installation
    alert('To install TradeBitcoin:\n\n1. Tap the Share button (square with arrow) at the bottom\n2. Scroll down and tap "Add to Home Screen"\n3. Tap "Add" to confirm')
  }

  const dismissInstallPrompt = () => {
    setShowInstallPrompt(false)
    // Don't show again for this session
    localStorage.setItem('pwaInstallDismissed', Date.now().toString())
  }

  const dismissOfflineAlert = () => {
    setShowOfflineAlert(false)
  }

  const formatInstallInstructions = () => {
    if (isIOS) {
      return {
        title: "Install TradeBitcoin",
        description: "Tap the Share button and select 'Add to Home Screen'",
        icon: <Smartphone className="h-5 w-5" />,
        action: handleIOSInstall,
        actionText: "Show Instructions"
      }
    } else {
      return {
        title: "Install TradeBitcoin App",
        description: "Get the full app experience with offline access",
        icon: <Download className="h-5 w-5" />,
        action: handleInstallClick,
        actionText: "Install Now"
      }
    }
  }

  const installInfo = formatInstallInstructions()

  if (isInstalled || isStandalone) {
    return (
      <div className={`space-y-4 ${className}`}>
        {/* App installed indicator */}
        <Card className="bg-green-50 border-green-200">
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <div className="flex-1">
                <p className="text-sm font-medium text-green-800">
                  TradeBitcoin is installed
                </p>
                <p className="text-xs text-green-600">
                  You're using the app in standalone mode
                </p>
              </div>
              <Badge variant="secondary" className="bg-green-100 text-green-800">
                Installed
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Offline status alert */}
        {showOfflineAlert && (
          <Alert className="border-orange-200 bg-orange-50">
            <WifiOff className="h-4 w-4" />
            <AlertDescription className="flex items-center justify-between">
              <span className="text-sm">You're offline. Some features may be limited.</span>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={dismissOfflineAlert}
                className="ml-2"
              >
                <X className="h-3 w-3" />
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {/* App features */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center space-x-2">
              <Star className="h-5 w-5 text-yellow-500" />
              <span>App Features</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center space-x-3">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <span className="text-sm">Offline trading capabilities</span>
            </div>
            <div className="flex items-center space-x-3">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <span className="text-sm">Push notifications</span>
            </div>
            <div className="flex items-center space-x-3">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <span className="text-sm">Fast loading times</span>
            </div>
            <div className="flex items-center space-x-3">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <span className="text-sm">Home screen icon</span>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Don't render anything visible when there's nothing to show
  // This prevents the component from blocking clicks on the page
  if (!showInstallPrompt && !showOfflineAlert && !isIOS) {
    return null
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Install prompt */}
      {showInstallPrompt && isInstallable && (
        <Card className="border-blue-200 bg-blue-50">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg flex items-center space-x-2">
                {installInfo.icon}
                <span>{installInfo.title}</span>
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={dismissInstallPrompt}
                className="h-8 w-8 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <CardDescription className="text-blue-700">
              {installInfo.description}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex space-x-3">
              <Button 
                onClick={installInfo.action}
                className="flex-1 bg-blue-600 hover:bg-blue-700"
              >
                {installInfo.actionText}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              <Button 
                variant="outline" 
                onClick={dismissInstallPrompt}
                className="flex-1"
              >
                Maybe Later
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Offline alert */}
      {showOfflineAlert && (
        <Alert className="border-orange-200 bg-orange-50">
          <WifiOff className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span className="text-sm">You're offline. Some features may be limited.</span>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={dismissOfflineAlert}
              className="ml-2"
            >
              <X className="h-3 w-3" />
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Install reminder for iOS */}
      {isIOS && !showInstallPrompt && (
        <Card className="border-purple-200 bg-purple-50">
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <Info className="h-5 w-5 text-purple-600" />
              <div className="flex-1">
                <p className="text-sm font-medium text-purple-800">
                  Install TradeBitcoin
                </p>
                <p className="text-xs text-purple-600">
                  Tap Share → Add to Home Screen
                </p>
              </div>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setShowInstallPrompt(true)}
              >
                <Settings className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Connection status */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              {isOnline ? (
                <Wifi className="h-5 w-5 text-green-600" />
              ) : (
                <WifiOff className="h-5 w-5 text-red-600" />
              )}
              <div>
                <p className="text-sm font-medium">
                  {isOnline ? 'Online' : 'Offline'}
                </p>
                <p className="text-xs text-gray-500">
                  {isOnline ? 'All features available' : 'Limited functionality'}
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => window.location.reload()}
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}