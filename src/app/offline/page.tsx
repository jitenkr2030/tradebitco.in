"use client"

import { useState, useEffect } from 'react'
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { 
  WifiOff, 
  RefreshCw, 
  Smartphone, 
  BarChart3, 
  TrendingUp, 
  Shield,
  Clock,
  AlertTriangle,
  CheckCircle,
  Database,
  Settings
} from "lucide-react"

export default function OfflinePage() {
  const [isOnline, setIsOnline] = useState(false)
  const [lastSync, setLastSync] = useState<Date | null>(null)
  const [cachedData, setCachedData] = useState({
    portfolio: null,
    trades: [],
    marketData: {},
    bots: []
  })

  useEffect(() => {
    // Check online status
    updateOnlineStatus()
    window.addEventListener('online', updateOnlineStatus)
    window.addEventListener('offline', updateOnlineStatus)

    // Load cached data from localStorage
    loadCachedData()
    
    // Get last sync time
    const lastSyncTime = localStorage.getItem('lastSyncTime')
    if (lastSyncTime) {
      setLastSync(new Date(lastSyncTime))
    }

    return () => {
      window.removeEventListener('online', updateOnlineStatus)
      window.removeEventListener('offline', updateOnlineStatus)
    }
  }, [])

  const updateOnlineStatus = () => {
    setIsOnline(navigator.onLine)
  }

  const loadCachedData = () => {
    try {
      const cachedPortfolio = localStorage.getItem('cachedPortfolio')
      const cachedTrades = localStorage.getItem('cachedTrades')
      const cachedMarketData = localStorage.getItem('cachedMarketData')
      const cachedBots = localStorage.getItem('cachedBots')

      setCachedData({
        portfolio: cachedPortfolio ? JSON.parse(cachedPortfolio) : null,
        trades: cachedTrades ? JSON.parse(cachedTrades) : [],
        marketData: cachedMarketData ? JSON.parse(cachedMarketData) : {},
        bots: cachedBots ? JSON.parse(cachedBots) : []
      })
    } catch (error) {
      console.error('Failed to load cached data:', error)
    }
  }

  const handleRefresh = () => {
    window.location.reload()
  }

  const formatTimeAgo = (date: Date) => {
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / (1000 * 60))
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`
    return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-gray-900 p-4">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center py-8">
          <div className="flex justify-center mb-4">
            <div className="relative">
              <WifiOff className="h-16 w-16 text-orange-500" />
              <div className="absolute -top-1 -right-1">
                <div className="h-3 w-3 bg-orange-500 rounded-full animate-pulse"></div>
              </div>
            </div>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">
            You're Offline
          </h1>
          <p className="text-gray-400">
            TradeBitcoin is running in offline mode. Some features may be limited.
          </p>
        </div>

        {/* Connection Status */}
        <Card className="bg-gray-800/50 border-gray-700">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-white">
              {isOnline ? (
                <CheckCircle className="h-5 w-5 text-green-500" />
              ) : (
                <WifiOff className="h-5 w-5 text-orange-500" />
              )}
              <span>Connection Status</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center p-4 bg-gray-700/50 rounded-lg">
                <div className={`text-sm font-medium ${isOnline ? 'text-green-400' : 'text-orange-400'}`}>
                  {isOnline ? 'Online' : 'Offline'}
                </div>
                <div className="text-xs text-gray-400 mt-1">
                  Network Status
                </div>
              </div>
              
              <div className="text-center p-4 bg-gray-700/50 rounded-lg">
                <div className="text-sm font-medium text-blue-400">
                  {lastSync ? formatTimeAgo(lastSync) : 'Never'}
                </div>
                <div className="text-xs text-gray-400 mt-1">
                  Last Sync
                </div>
              </div>
              
              <div className="text-center p-4 bg-gray-700/50 rounded-lg">
                <div className="text-sm font-medium text-purple-400">
                  {cachedData.trades.length} trades
                </div>
                <div className="text-xs text-gray-400 mt-1">
                  Cached Data
                </div>
              </div>
            </div>
            
            <div className="mt-4 flex justify-center">
              <Button onClick={handleRefresh} className="bg-blue-600 hover:bg-blue-700">
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh Connection
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Available Features */}
        <Card className="bg-gray-800/50 border-gray-700">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-white">
              <Smartphone className="h-5 w-5 text-green-500" />
              <span>Available Offline Features</span>
            </CardTitle>
            <CardDescription className="text-gray-400">
              These features work even when you're offline
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center space-x-3 p-3 bg-gray-700/30 rounded-lg">
                <BarChart3 className="h-5 w-5 text-blue-400" />
                <div>
                  <div className="text-sm font-medium text-white">View Portfolio</div>
                  <div className="text-xs text-gray-400">Access your cached portfolio data</div>
                </div>
              </div>
              
              <div className="flex items-center space-x-3 p-3 bg-gray-700/30 rounded-lg">
                <TrendingUp className="h-5 w-5 text-green-400" />
                <div>
                  <div className="text-sm font-medium text-white">Trade History</div>
                  <div className="text-xs text-gray-400">View your recent trades</div>
                </div>
              </div>
              
              <div className="flex items-center space-x-3 p-3 bg-gray-700/30 rounded-lg">
                <Database className="h-5 w-5 text-purple-400" />
                <div>
                  <div className="text-sm font-medium text-white">Market Data</div>
                  <div className="text-xs text-gray-400">Cached market information</div>
                </div>
              </div>
              
              <div className="flex items-center space-x-3 p-3 bg-gray-700/30 rounded-lg">
                <Settings className="h-5 w-5 text-yellow-400" />
                <div>
                  <div className="text-sm font-medium text-white">App Settings</div>
                  <div className="text-xs text-gray-400">Configure your preferences</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Limited Features */}
        <Card className="bg-gray-800/50 border-gray-700">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-white">
              <AlertTriangle className="h-5 w-5 text-orange-500" />
              <span>Limited Features</span>
            </CardTitle>
            <CardDescription className="text-gray-400">
              These features require an internet connection
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-gray-700/30 rounded-lg">
                <div className="flex items-center space-x-3">
                  <Shield className="h-5 w-5 text-red-400" />
                  <div>
                    <div className="text-sm font-medium text-white">Live Trading</div>
                    <div className="text-xs text-gray-400">Real-time order execution</div>
                  </div>
                </div>
                <Badge variant="outline" className="text-red-400 border-red-400">
                  Offline
                </Badge>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-gray-700/30 rounded-lg">
                <div className="flex items-center space-x-3">
                  <TrendingUp className="h-5 w-5 text-red-400" />
                  <div>
                    <div className="text-sm font-medium text-white">Real-time Data</div>
                    <div className="text-xs text-gray-400">Live market prices</div>
                  </div>
                </div>
                <Badge variant="outline" className="text-red-400 border-red-400">
                  Offline
                </Badge>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-gray-700/30 rounded-lg">
                <div className="flex items-center space-x-3">
                  <Database className="h-5 w-5 text-red-400" />
                  <div>
                    <div className="text-sm font-medium text-white">Push Notifications</div>
                    <div className="text-xs text-gray-400">Trading alerts</div>
                  </div>
                </div>
                <Badge variant="outline" className="text-red-400 border-red-400">
                  Offline
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card className="bg-gray-800/50 border-gray-700">
          <CardHeader>
            <CardTitle className="text-white">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Button 
                variant="outline" 
                className="border-gray-600 hover:border-gray-500"
                onClick={() => window.location.href = '/portfolio'}
              >
                <BarChart3 className="h-4 w-4 mr-2" />
                View Portfolio
              </Button>
              
              <Button 
                variant="outline" 
                className="border-gray-600 hover:border-gray-500"
                onClick={() => window.location.href = '/trading-bots'}
              >
                <Settings className="h-4 w-4 mr-2" />
                Manage Bots
              </Button>
              
              <Button 
                variant="outline" 
                className="border-gray-600 hover:border-gray-500"
                onClick={() => window.location.href = '/markets'}
              >
                <TrendingUp className="h-4 w-4 mr-2" />
                Market Data
              </Button>
              
              <Button 
                variant="outline" 
                className="border-gray-600 hover:border-gray-500"
                onClick={handleRefresh}
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Check Connection
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center py-8">
          <div className="flex items-center justify-center space-x-2 text-gray-400 mb-2">
            <Clock className="h-4 w-4" />
            <span className="text-sm">
              Data is cached and will sync when you're back online
            </span>
          </div>
          <p className="text-xs text-gray-500">
            TradeBitcoin PWA v{process.env.NEXT_PUBLIC_APP_VERSION || '1.0.0'}
          </p>
        </div>
      </div>
    </div>
  )
}