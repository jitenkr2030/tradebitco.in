'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { 
  Smartphone, 
  Download, 
  QrCode, 
  Apple, 
  Chrome,
  Shield,
  Zap,
  BarChart3,
  Bot,
  TrendingUp,
  Wifi,
  WifiOff,
  CheckCircle,
  Star,
  ArrowRight,
  Play,
  Settings,
  Activity,
  Users,
  Award,
  Globe,
  Lock
} from "lucide-react"
import PWAInstallPrompt from '@/components/pwa/pwa-install-prompt'
import Link from 'next/link'

export default function MobilePage() {
  const [isOnline, setIsOnline] = useState(true)
  const [installMethod, setInstallMethod] = useState<'pwa' | 'ios' | 'android'>('pwa')
  const [showQRCode, setShowQRCode] = useState(false)

  useEffect(() => {
    // Check online status
    setIsOnline(navigator.onLine)
    
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)
    
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    
    // Detect device type
    const userAgent = navigator.userAgent.toLowerCase()
    if (/iphone|ipad|ipod/.test(userAgent)) {
      setInstallMethod('ios')
    } else if (/android/.test(userAgent)) {
      setInstallMethod('android')
    }
    
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  const handleInstallApp = () => {
    if (installMethod === 'ios') {
      alert('To install TradeBitcoin on iOS:\n\n1. Tap the Share button (square with arrow) at the bottom\n2. Scroll down and tap "Add to Home Screen"\n3. Tap "Add" to confirm')
    } else {
      // Try to trigger PWA install for Android/desktop
      const deferredPrompt = (window as any).deferredPrompt
      if (deferredPrompt) {
        deferredPrompt.prompt()
        deferredPrompt.userChoice.then((choiceResult: any) => {
          if (choiceResult.outcome === 'accepted') {
            console.log('User accepted the install prompt')
          } else {
            console.log('User dismissed the install prompt')
          }
          (window as any).deferredPrompt = null
        })
      } else {
        setShowQRCode(true)
      }
    }
  }

  const getInstallInstructions = () => {
    switch (installMethod) {
      case 'ios':
        return {
          title: 'Install on iPhone/iPad',
          description: 'Add TradeBitcoin to your home screen for quick access',
          icon: <Apple className="h-6 w-6" />,
          steps: [
            'Tap the Share button (square with arrow)',
            'Scroll down and tap "Add to Home Screen"',
            'Tap "Add" to confirm installation'
          ]
        }
      case 'android':
        return {
          title: 'Install on Android',
          description: 'Install TradeBitcoin as a native app on your device',
          icon: <Chrome className="h-6 w-6" />,
          steps: [
            'Tap the install button below',
            'Select "Install" or "Add to Home screen"',
            'Tap "Add" to confirm installation'
          ]
        }
      default:
        return {
          title: 'Install TradeBitcoin App',
          description: 'Install as a progressive web app on any device',
          icon: <Globe className="h-6 w-6" />,
          steps: [
            'Click the install button below',
            'Follow your browser\'s installation prompts',
            'Access the app from your home screen or apps menu'
          ]
        }
    }
  }

  const installInfo = getInstallInstructions()

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-blue-950 to-gray-900">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-900/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center space-x-2">
              <div className="h-8 w-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <BarChart3 className="h-5 w-5 text-white" />
              </div>
              <span className="text-white font-bold text-xl">TradeBitcoin</span>
            </Link>
            
            <div className="flex items-center space-x-4">
              <Link href="/">
                <Button variant="ghost" className="text-gray-300 hover:text-white">
                  Back to Home
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-16 px-4">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-12">
            <Badge className="mb-4 bg-blue-600/20 text-blue-300">
              Mobile App Available
            </Badge>
            <h1 className="text-4xl md:text-6xl font-bold text-white mb-6">
              Trade Bitcoin On
              <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                {" "}The Go
              </span>
            </h1>
            <p className="text-xl md:text-2xl text-gray-300 max-w-3xl mx-auto">
              Install TradeBitcoin on your mobile device for the ultimate trading experience. 
              Get real-time notifications, offline trading, and seamless mobile payments.
            </p>
          </div>

          {/* Install CTA */}
          <div className="flex flex-col lg:flex-row gap-8 items-center justify-center mb-16">
            <div className="flex-1 max-w-md">
              <Card className="bg-gray-800/50 border-gray-700">
                <CardHeader>
                  <CardTitle className="text-2xl text-white flex items-center space-x-3">
                    {installInfo.icon}
                    <span>{installInfo.title}</span>
                  </CardTitle>
                  <CardDescription className="text-gray-300">
                    {installInfo.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Install Steps */}
                  <div className="space-y-3">
                    {installInfo.steps.map((step, index) => (
                      <div key={index} className="flex items-start space-x-3">
                        <div className="flex-shrink-0 w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center">
                          <span className="text-white text-xs font-bold">{index + 1}</span>
                        </div>
                        <p className="text-gray-300 text-sm">{step}</p>
                      </div>
                    ))}
                  </div>

                  {/* Install Button */}
                  <Button 
                    size="lg" 
                    className="w-full bg-green-600 hover:bg-green-700 text-lg py-4"
                    onClick={handleInstallApp}
                  >
                    <Download className="mr-2 h-5 w-5" />
                    Install Now
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>

                  {/* QR Code Option */}
                  <Button 
                    variant="outline" 
                    className="w-full border-gray-600 hover:border-gray-500"
                    onClick={() => setShowQRCode(!showQRCode)}
                  >
                    <QrCode className="mr-2 h-5 w-5" />
                    {showQRCode ? 'Hide QR Code' : 'Show QR Code'}
                  </Button>

                  {showQRCode && (
                    <div className="bg-gray-900 rounded-lg p-6 text-center">
                      <div className="w-48 h-48 bg-white rounded-lg mx-auto mb-4 flex items-center justify-center">
                        <QrCode className="h-32 w-32 text-gray-800" />
                      </div>
                      <p className="text-gray-400 text-sm">
                        Scan this QR code with your mobile device
                      </p>
                    </div>
                  )}

                  {/* App Store Badges */}
                  <div className="pt-4 border-t border-gray-700">
                    <p className="text-gray-400 text-sm mb-3 text-center">
                      Also available on app stores:
                    </p>
                    <div className="flex justify-center space-x-4">
                      <div className="bg-black rounded-lg px-4 py-2 flex items-center space-x-2 cursor-pointer hover:bg-gray-800 transition-colors">
                        <Apple className="h-6 w-6 text-white" />
                        <div className="text-left">
                          <p className="text-white text-xs">Download on the</p>
                          <p className="text-white text-sm font-semibold">App Store</p>
                        </div>
                      </div>
                      <div className="bg-black rounded-lg px-4 py-2 flex items-center space-x-2 cursor-pointer hover:bg-gray-800 transition-colors">
                        <div className="h-6 w-6 bg-green-400 rounded flex items-center justify-center">
                          <span className="text-black text-xs font-bold">P</span>
                        </div>
                        <div className="text-left">
                          <p className="text-white text-xs">Get it on</p>
                          <p className="text-white text-sm font-semibold">Google Play</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Mobile App Preview */}
            <div className="flex-1 max-w-sm">
              <div className="relative">
                <div className="relative mx-auto max-w-sm">
                  {/* Phone Frame */}
                  <div className="relative bg-gray-900 rounded-[3rem] p-4 shadow-2xl">
                    <div className="absolute top-8 left-1/2 transform -translate-x-1/2 w-32 h-6 bg-black rounded-full"></div>
                    <div className="bg-black rounded-[2.5rem] overflow-hidden shadow-inner">
                      {/* Screen Content */}
                      <div className="aspect-[9/19.5] bg-gradient-to-b from-gray-950 to-blue-950 relative overflow-hidden">
                        {/* Status Bar */}
                        <div className="flex justify-between items-center px-6 py-2 text-white text-xs">
                          <span>9:41</span>
                          <div className="flex space-x-1">
                            <div className="w-4 h-3 bg-white rounded-sm"></div>
                            <div className="w-1 h-3 bg-white rounded-sm"></div>
                            <div className="w-6 h-3 bg-white rounded-sm"></div>
                          </div>
                        </div>
                        
                        {/* App Content */}
                        <div className="px-4 py-6">
                          <div className="text-center mb-6">
                            <div className="h-8 w-8 bg-blue-600 rounded-lg mx-auto mb-2 flex items-center justify-center">
                              <BarChart3 className="h-5 w-5 text-white" />
                            </div>
                            <h4 className="text-white font-bold text-lg">TradeBitcoin</h4>
                          </div>
                          
                          {/* Trading Card */}
                          <div className="bg-gray-800/50 rounded-xl p-4 mb-4">
                            <div className="flex justify-between items-start mb-2">
                              <div>
                                <p className="text-gray-400 text-xs">BTC/USD</p>
                                <p className="text-white font-bold text-lg">$43,250</p>
                              </div>
                              <div className="bg-green-500/20 px-2 py-1 rounded">
                                <p className="text-green-400 text-xs font-semibold">+2.4%</p>
                              </div>
                            </div>
                            <div className="h-16 bg-gradient-to-r from-blue-600/20 to-purple-600/20 rounded-lg flex items-center justify-center">
                              <Activity className="h-8 w-8 text-blue-400" />
                            </div>
                          </div>
                          
                          {/* Quick Actions */}
                          <div className="grid grid-cols-2 gap-3 mb-4">
                            <Button className="bg-green-600 hover:bg-green-700 h-12 text-sm">
                              Buy
                            </Button>
                            <Button variant="outline" className="border-red-600 text-red-400 hover:bg-red-600/20 h-12 text-sm">
                              Sell
                            </Button>
                          </div>
                          
                          {/* Portfolio Summary */}
                          <div className="bg-gray-800/30 rounded-xl p-3">
                            <p className="text-gray-400 text-xs mb-1">Portfolio Value</p>
                            <p className="text-white font-bold">$12,450.00</p>
                            <p className="text-green-400 text-xs">+$234.50 (1.92%)</p>
                          </div>
                        </div>
                        
                        {/* Bottom Navigation */}
                        <div className="absolute bottom-0 left-0 right-0 bg-gray-900/90 backdrop-blur-sm border-t border-gray-800">
                          <div className="flex justify-around py-2">
                            <div className="flex flex-col items-center p-2">
                              <BarChart3 className="h-5 w-5 text-blue-400" />
                              <span className="text-xs text-blue-400 mt-1">Trade</span>
                            </div>
                            <div className="flex flex-col items-center p-2">
                              <Bot className="h-5 w-5 text-gray-400" />
                              <span className="text-xs text-gray-400 mt-1">Bots</span>
                            </div>
                            <div className="flex flex-col items-center p-2">
                              <TrendingUp className="h-5 w-5 text-gray-400" />
                              <span className="text-xs text-gray-400 mt-1">Portfolio</span>
                            </div>
                            <div className="flex flex-col items-center p-2">
                              <Settings className="h-5 w-5 text-gray-400" />
                              <span className="text-xs text-gray-400 mt-1">Settings</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Floating Elements */}
                <div className="absolute -top-4 -right-4 animate-bounce">
                  <div className="h-8 w-8 bg-green-500 rounded-full flex items-center justify-center">
                    <CheckCircle className="h-5 w-5 text-white" />
                  </div>
                </div>
                <div className="absolute -bottom-4 -left-4 animate-bounce delay-500">
                  <div className="h-8 w-8 bg-blue-500 rounded-full flex items-center justify-center">
                    <Star className="h-5 w-5 text-white" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Features Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-16">
            <Card className="bg-gray-800/50 border-gray-700 hover:border-blue-500 transition-all duration-300">
              <CardHeader>
                <div className="h-12 w-12 bg-blue-600/20 rounded-lg flex items-center justify-center mb-4">
                  <Zap className="h-6 w-6 text-blue-400" />
                </div>
                <CardTitle className="text-white">Lightning Fast</CardTitle>
                <CardDescription className="text-gray-400">
                  Optimized for mobile with instant loading and smooth animations
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="bg-gray-800/50 border-gray-700 hover:border-green-500 transition-all duration-300">
              <CardHeader>
                <div className="h-12 w-12 bg-green-600/20 rounded-lg flex items-center justify-center mb-4">
                  <Shield className="h-6 w-6 text-green-400" />
                </div>
                <CardTitle className="text-white">Bank-Level Security</CardTitle>
                <CardDescription className="text-gray-400">
                  Enterprise-grade encryption and biometric authentication
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="bg-gray-800/50 border-gray-700 hover:border-purple-500 transition-all duration-300">
              <CardHeader>
                <div className="h-12 w-12 bg-purple-600/20 rounded-lg flex items-center justify-center mb-4">
                  <Wifi className="h-6 w-6 text-purple-400" />
                </div>
                <CardTitle className="text-white">Offline Trading</CardTitle>
                <CardDescription className="text-gray-400">
                  Trade even without internet connection with offline mode
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="bg-gray-800/50 border-gray-700 hover:border-yellow-500 transition-all duration-300">
              <CardHeader>
                <div className="h-12 w-12 bg-yellow-600/20 rounded-lg flex items-center justify-center mb-4">
                  <Bot className="h-6 w-6 text-yellow-400" />
                </div>
                <CardTitle className="text-white">AI Trading Bots</CardTitle>
                <CardDescription className="text-gray-400">
                  Automated trading strategies powered by artificial intelligence
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="bg-gray-800/50 border-gray-700 hover:border-red-500 transition-all duration-300">
              <CardHeader>
                <div className="h-12 w-12 bg-red-600/20 rounded-lg flex items-center justify-center mb-4">
                  <TrendingUp className="h-6 w-6 text-red-400" />
                </div>
                <CardTitle className="text-white">Real-time Alerts</CardTitle>
                <CardDescription className="text-gray-400">
                  Instant push notifications for trading opportunities
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="bg-gray-800/50 border-gray-700 hover:border-cyan-500 transition-all duration-300">
              <CardHeader>
                <div className="h-12 w-12 bg-cyan-600/20 rounded-lg flex items-center justify-center mb-4">
                  <Users className="h-6 w-6 text-cyan-400" />
                </div>
                <CardTitle className="text-white">150K+ Traders</CardTitle>
                <CardDescription className="text-gray-400">
                  Join a community of successful cryptocurrency traders
                </CardDescription>
              </CardHeader>
            </Card>
          </div>

          {/* Trust Indicators */}
          <div className="text-center">
            <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-12 text-gray-400">
              <div className="flex items-center space-x-2">
                <Award className="h-5 w-5 text-yellow-400" />
                <span>4.8/5 Rating</span>
              </div>
              <div className="flex items-center space-x-2">
                <Users className="h-5 w-5 text-blue-400" />
                <span>150K+ Active Traders</span>
              </div>
              <div className="flex items-center space-x-2">
                <Shield className="h-5 w-5 text-green-400" />
                <span>99.9% Uptime</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PWA Install Prompt (Floating) */}
      <div className="fixed bottom-4 right-4 z-50 max-w-sm">
        <PWAInstallPrompt />
      </div>

      {/* Offline Alert */}
      {!isOnline && (
        <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 max-w-md">
          <Alert className="border-orange-200 bg-orange-50">
            <WifiOff className="h-4 w-4" />
            <AlertDescription className="text-center">
              You're offline. Some features may be limited.
            </AlertDescription>
          </Alert>
        </div>
      )}
    </div>
  )
}