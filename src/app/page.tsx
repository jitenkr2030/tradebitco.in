'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  ArrowRight, 
  TrendingUp, 
  Shield, 
  Zap, 
  BarChart3, 
  Bot, 
  Users, 
  DollarSign, 
  Crown,
  Star,
  CheckCircle,
  Play,
  ChevronDown,
  Sparkles,
  Target,
  Globe,
  Lock,
  Rocket,
  Award,
  Heart,
  MessageSquare,
  TrendingDown,
  Activity,
  Database,
  Code,
  Smartphone,
  Monitor,
  Download,
  Twitter,
  Linkedin,
  Github,
  Settings
} from 'lucide-react'
import Link from 'next/link'
import PWAInstallPrompt from '@/components/pwa/pwa-install-prompt'

export default function HomePage() {
  const [mounted, setMounted] = useState(false)
  const [activeTab, setActiveTab] = useState('bots')
  const [isScrolled, setIsScrolled] = useState(false)

  useEffect(() => {
    setMounted(true)
    
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50)
    }
    
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  if (!mounted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-950 via-blue-950 to-gray-900">
        <nav className="fixed top-0 w-full z-50 bg-gray-900/95 backdrop-blur-md border-b border-gray-800">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="h-8 w-8 bg-blue-600 rounded-lg flex items-center justify-center">
                  <BarChart3 className="h-5 w-5 text-white" />
                </div>
                <span className="text-white font-bold text-xl">TradeBitcoin</span>
              </div>
              <div className="flex items-center space-x-4">
                <Button asChild variant="ghost" className="text-gray-300 hover:text-white">
                  <Link href="/login">Sign In</Link>
                </Button>
                <Button asChild className="bg-blue-600 hover:bg-blue-700">
                  <Link href="/login">Get Started</Link>
                </Button>
              </div>
            </div>
          </div>
        </nav>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-blue-950 to-gray-900">
      {/* Navigation */}
      <nav className={`fixed top-0 w-full z-50 transition-all duration-300 ${
        isScrolled ? 'bg-gray-900/95 backdrop-blur-md border-b border-gray-800' : 'bg-transparent'
      }`}>
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="h-8 w-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <BarChart3 className="h-5 w-5 text-white" />
              </div>
              <span className="text-white font-bold text-xl">TradeBitcoin</span>
            </div>
            
            <div className="hidden md:flex items-center space-x-8">
              <Link href="#features" className="text-gray-300 hover:text-white transition-colors">Features</Link>
              <Link href="#pricing" className="text-gray-300 hover:text-white transition-colors">Pricing</Link>
              <Link href="/mobile" className="text-green-400 hover:text-green-300 transition-colors font-semibold">
                <Smartphone className="inline h-4 w-4 mr-1" />
                Mobile App
              </Link>
              <Link href="#demo" className="text-gray-300 hover:text-white transition-colors">Demo</Link>
              <Link href="#testimonials" className="text-gray-300 hover:text-white transition-colors">Reviews</Link>
            </div>
            
            <div className="flex items-center space-x-4">
              <Button asChild variant="ghost" className="text-gray-300 hover:text-white">
                <Link href="/login">Sign In</Link>
              </Button>
              <Button asChild className="bg-blue-600 hover:bg-blue-700">
                <Link href="/login">Get Started</Link>
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile App Banner - ENHANCED */}
      <div className="bg-gradient-to-r from-green-600 to-blue-600 py-4 shadow-lg">
        <div className="container mx-auto px-4">
          <div className="flex flex-col sm:flex-row items-center justify-between space-y-3 sm:space-y-0">
            <div className="flex items-center space-x-3">
              <div className="bg-white/20 p-2 rounded-full">
                <Smartphone className="h-6 w-6 text-white" />
              </div>
              <div>
                <span className="text-white font-bold text-lg">
                  🚀 TradeBitcoin Mobile App is LIVE!
                </span>
                <p className="text-green-100 text-sm hidden sm:block">
                  Install now for AI-powered trading on the go
                </p>
              </div>
            </div>
            <Button asChild variant="secondary" className="bg-white text-green-600 hover:bg-gray-100 text-sm font-semibold px-6 py-3 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200">
              <Link href="/mobile">
                <Download className="mr-2 h-4 w-4" />
                Download Now
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* PWA Install Prompt - only show when installable, never block page */}
      <div className="fixed top-20 right-4 z-40 max-w-sm pointer-events-none">
        <div className="pointer-events-auto">
          <PWAInstallPrompt />
        </div>
      </div>

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-16">
        {/* Animated Background */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-20 left-10 w-72 h-72 bg-blue-600/20 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
          <div className="absolute top-1/2 left-1/2 w-80 h-80 bg-green-600/10 rounded-full blur-3xl animate-pulse delay-2000"></div>
        </div>

        {/* Floating Elements */}
        <div className="absolute top-20 right-20 animate-float">
          <Card className="bg-gray-800/50 backdrop-blur-sm border-gray-700">
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <TrendingUp className="h-4 w-4 text-green-400" />
                <span className="text-green-400 text-sm font-semibold">+2.4%</span>
              </div>
              <div className="text-xs text-gray-400 mt-1">BTC 24h</div>
            </CardContent>
          </Card>
        </div>

        <div className="absolute bottom-20 left-20 animate-float delay-500">
          <Card className="bg-gray-800/50 backdrop-blur-sm border-gray-700">
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <Activity className="h-4 w-4 text-blue-400" />
                <span className="text-blue-400 text-sm font-semibold">$43,250</span>
              </div>
              <div className="text-xs text-gray-400 mt-1">Current Price</div>
            </CardContent>
          </Card>
        </div>

        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-6xl mx-auto text-center">
            {/* Badge */}
            <div className="inline-flex items-center space-x-2 bg-blue-600/10 border border-blue-600/30 rounded-full px-4 py-2 mb-8">
              <Sparkles className="h-4 w-4 text-blue-400" />
              <span className="text-blue-400 text-sm font-medium">AI-Powered Trading Platform</span>
            </div>

            {/* Main Heading */}
            <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 leading-tight">
              Trade Bitcoin with
              <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                {" "}Superhuman Intelligence
              </span>
            </h1>

            {/* Subtitle */}
            <p className="text-xl md:text-2xl text-gray-300 mb-12 max-w-3xl mx-auto leading-relaxed">
              Experience the future of cryptocurrency trading with advanced AI analytics, 
              automated trading bots, and real-time market insights that give you the edge.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-6 justify-center items-center mb-8">
              <Button asChild size="lg" className="bg-blue-600 hover:bg-blue-700 text-lg px-8 py-4 h-auto group">
                <Link href="/login">
                  Start Trading Free
                  <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="text-lg px-8 py-4 h-auto border-gray-600 hover:border-gray-500">
                <a href="#demo">
                  <Play className="mr-2 h-5 w-5" />
                  Watch Demo
                </a>
              </Button>
            </div>

            {/* PROMINENT Mobile App Download Button */}
            <div className="bg-gradient-to-r from-green-600 to-emerald-700 rounded-2xl p-8 mb-8 shadow-2xl border-2 border-green-500/30">
              <div className="text-center mb-6">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-white/20 rounded-full mb-4">
                  <Smartphone className="h-8 w-8 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-2">🚀 TradeBitcoin Mobile App</h3>
                <p className="text-green-100 text-lg">Experience the future of crypto trading on your mobile device</p>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                <Button 
                  asChild
                  size="lg" 
                  className="flex-1 max-w-md w-full bg-white text-green-700 hover:bg-gray-100 text-xl px-8 py-6 h-auto group shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 border-2 border-green-300"
                >
                  <Link href="/mobile">
                    <Download className="mr-3 h-7 w-7" />
                    <span className="font-bold">Download Mobile App</span>
                    <ArrowRight className="ml-3 h-7 w-7 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </Button>
              </div>
              
              <div className="mt-6 text-center">
                <p className="text-green-100 font-medium">
                  📱 Available for iOS & Android • 🆓 Free • 🚫 No Ads • 📶 Offline Support
                </p>
              </div>
            </div>

            {/* Trust Indicators */}
            <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-12 text-gray-400">
              <div className="flex items-center space-x-2">
                <Shield className="h-5 w-5 text-green-400" />
                <span>Bank-Level Security</span>
              </div>
              <div className="flex items-center space-x-2">
                <Users className="h-5 w-5 text-blue-400" />
                <span>150K+ Active Traders</span>
              </div>
              <div className="flex items-center space-x-2">
                <Award className="h-5 w-5 text-purple-400" />
                <span>99.9% Uptime</span>
              </div>
            </div>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 animate-bounce">
          <ChevronDown className="h-6 w-6 text-gray-400" />
        </div>
      </section>

      {/* Mobile App Download Section */}
      <section className="py-20 bg-gradient-to-r from-blue-900/20 to-purple-900/20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <Badge variant="secondary" className="mb-4 bg-blue-600/20 text-blue-300">
              Mobile App Available
            </Badge>
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
              Trade On The Go
            </h2>
            <p className="text-xl text-gray-300 max-w-3xl mx-auto">
              Install TradeBitcoin on your mobile device for the ultimate trading experience. 
              Get real-time notifications, offline trading, and seamless mobile payments.
            </p>
          </div>

          <div className="max-w-6xl mx-auto">
            <div className="grid md:grid-cols-2 gap-12 items-center">
              {/* Mobile App Features */}
              <div className="space-y-6">
                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0">
                    <div className="h-12 w-12 bg-blue-600/20 rounded-lg flex items-center justify-center">
                      <Smartphone className="h-6 w-6 text-blue-400" />
                    </div>
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-white mb-2">Native Mobile Experience</h3>
                    <p className="text-gray-300">Install as a native app on your home screen with full PWA support</p>
                  </div>
                </div>

                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0">
                    <div className="h-12 w-12 bg-green-600/20 rounded-lg flex items-center justify-center">
                      <Zap className="h-6 w-6 text-green-400" />
                    </div>
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-white mb-2">Lightning Fast</h3>
                    <p className="text-gray-300">Optimized for mobile with instant loading and smooth animations</p>
                  </div>
                </div>

                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0">
                    <div className="h-12 w-12 bg-purple-600/20 rounded-lg flex items-center justify-center">
                      <Shield className="h-6 w-6 text-purple-400" />
                    </div>
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-white mb-2">Secure & Private</h3>
                    <p className="text-gray-300">Bank-level security with biometric authentication and encryption</p>
                  </div>
                </div>

                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0">
                    <div className="h-12 w-12 bg-yellow-600/20 rounded-lg flex items-center justify-center">
                      <Activity className="h-6 w-6 text-yellow-400" />
                    </div>
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-white mb-2">Real-time Notifications</h3>
                    <p className="text-gray-300">Never miss a trading opportunity with push notifications</p>
                  </div>
                </div>

                {/* Download Buttons */}
                <div className="pt-6">
                  <div className="flex flex-col sm:flex-row gap-4">
                    <Button 
                      size="lg" 
                      className="bg-blue-600 hover:bg-blue-700 text-lg px-8 py-4 h-auto group flex-1"
                      onClick={() => {
                        const pwaPrompt = document.querySelector('[data-pwa-install]');
                        if (pwaPrompt) {
                          (pwaPrompt as HTMLElement).click();
                        }
                      }}
                    >
                      <Download className="mr-2 h-5 w-5" />
                      Install App
                      <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                    </Button>
                    <Button 
                      size="lg" 
                      variant="outline" 
                      className="text-lg px-8 py-4 h-auto border-gray-600 hover:border-gray-500 flex-1"
                      onClick={() => {
                        alert('Scan QR code with your mobile device to install TradeBitcoin');
                      }}
                    >
                      <Smartphone className="mr-2 h-5 w-5" />
                      QR Code
                    </Button>
                  </div>
                  <p className="text-sm text-gray-400 mt-4 text-center">
                    Free • No ads • Offline support available
                  </p>
                </div>
              </div>

              {/* Mobile App Preview */}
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
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 relative">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <Badge variant="secondary" className="mb-4 bg-gray-800 text-gray-300">
              Powerful Features
            </Badge>
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
              Everything You Need to Succeed
            </h2>
            <p className="text-xl text-gray-400 max-w-3xl mx-auto">
              Professional-grade trading tools designed for both beginners and institutional traders
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            <Card className="bg-gray-800/50 border-gray-700 hover:border-blue-500 transition-all duration-300 group">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="h-12 w-12 bg-blue-600/20 rounded-lg flex items-center justify-center mb-4 group-hover:bg-blue-600/30 transition-colors">
                    <Bot className="h-6 w-6 text-blue-400" />
                  </div>
                  <Badge className="bg-gradient-to-r from-green-500 to-blue-500 text-white border-0 text-xs">
                    8 Strategies
                  </Badge>
                </div>
                <CardTitle className="text-white text-xl">AI Trading Bots</CardTitle>
                <CardDescription className="text-gray-400">
                  Deploy intelligent trading strategies powered by machine learning algorithms
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-gray-300">
                  <li className="flex items-center">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-2" />
                    Grid Trading
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-2" />
                    DCA Strategies
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-2" />
                    Trend Following
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-2" />
                    Mean Reversion
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-2" />
                    +4 More Advanced Strategies
                  </li>
                </ul>
              </CardContent>
            </Card>

            <Card className="bg-gray-800/50 border-gray-700 hover:border-green-500 transition-all duration-300 group">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="h-12 w-12 bg-green-600/20 rounded-lg flex items-center justify-center mb-4 group-hover:bg-green-600/30 transition-colors">
                    <BarChart3 className="h-6 w-6 text-green-400" />
                  </div>
                  <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white border-0 text-xs">
                    AI-Powered
                  </Badge>
                </div>
                <CardTitle className="text-white text-xl">Advanced Analytics</CardTitle>
                <CardDescription className="text-gray-400">
                  Real-time market data and sophisticated AI analysis tools
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-gray-300">
                  <li className="flex items-center">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-2" />
                    Technical Indicators
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-2" />
                    Market Depth
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-2" />
                    Sentiment Analysis
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-2" />
                    ML Predictions
                  </li>
                </ul>
              </CardContent>
            </Card>

            <Card className="bg-gray-800/50 border-gray-700 hover:border-purple-500 transition-all duration-300 group">
              <CardHeader>
                <div className="h-12 w-12 bg-purple-600/20 rounded-lg flex items-center justify-center mb-4 group-hover:bg-purple-600/30 transition-colors">
                  <Shield className="h-6 w-6 text-purple-400" />
                </div>
                <CardTitle className="text-white text-xl">Enterprise Security</CardTitle>
                <CardDescription className="text-gray-400">
                  Bank-level security with advanced encryption and protection
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-gray-300">
                  <li className="flex items-center">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-2" />
                    2FA Authentication
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-2" />
                    Cold Storage
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-2" />
                    Audit Logs
                  </li>
                </ul>
              </CardContent>
            </Card>

            <Card className="bg-gray-800/50 border-gray-700 hover:border-yellow-500 transition-all duration-300 group">
              <CardHeader>
                <div className="h-12 w-12 bg-yellow-600/20 rounded-lg flex items-center justify-center mb-4 group-hover:bg-yellow-600/30 transition-colors">
                  <Zap className="h-6 w-6 text-yellow-400" />
                </div>
                <CardTitle className="text-white text-xl">Lightning Fast</CardTitle>
                <CardDescription className="text-gray-400">
                  Execute trades in milliseconds with optimized infrastructure
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-gray-300">
                  <li className="flex items-center">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-2" />
                    Sub-second Execution
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-2" />
                    Real-time Data
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-2" />
                    Global Servers
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Interactive Demo Section */}
      <section id="demo" className="py-20 bg-black/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <Badge variant="secondary" className="mb-4 bg-gray-800 text-gray-300">
              Live Demo
            </Badge>
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
              Experience the Platform
            </h2>
            <p className="text-xl text-gray-400 max-w-3xl mx-auto">
              Explore our powerful trading tools and features through this interactive demo
            </p>
          </div>

          <div className="max-w-6xl mx-auto">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-4 bg-gray-800 p-1">
                <TabsTrigger value="bots" className="data-[state=active]:bg-blue-600">
                  Trading Bots
                </TabsTrigger>
                <TabsTrigger value="analytics" className="data-[state=active]:bg-blue-600">
                  Analytics
                </TabsTrigger>
                <TabsTrigger value="portfolio" className="data-[state=active]:bg-blue-600">
                  Portfolio
                </TabsTrigger>
                <TabsTrigger value="social" className="data-[state=active]:bg-blue-600">
                  Social Trading
                </TabsTrigger>
              </TabsList>

              <TabsContent value="bots" className="mt-8">
                <Card className="bg-gray-800/50 border-gray-700">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <Bot className="mr-3 h-6 w-6 text-blue-400" />
                        <CardTitle className="text-white text-2xl">AI-Powered Trading Bots</CardTitle>
                      </div>
                      <Badge className="bg-gradient-to-r from-green-500 to-blue-500 text-white border-0">
                        8/8 Strategies Complete
                      </Badge>
                    </div>
                    <CardDescription className="text-gray-400 text-lg">
                      Deploy automated trading strategies with our advanced bot marketplace
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid md:grid-cols-2 gap-8">
                      <div className="space-y-6">
                        <div>
                          <h4 className="text-white font-semibold text-lg mb-3">Strategy Types</h4>
                          <div className="space-y-3">
                            <div className="flex items-center justify-between p-3 bg-gray-700/50 rounded-lg">
                              <div className="flex items-center">
                                <Target className="h-5 w-5 text-green-400 mr-3" />
                                <span className="text-gray-300">Grid Trading</span>
                              </div>
                              <Badge variant="secondary" className="bg-green-600/20 text-green-400">
                                Popular
                              </Badge>
                            </div>
                            <div className="flex items-center justify-between p-3 bg-gray-700/50 rounded-lg">
                              <div className="flex items-center">
                                <TrendingDown className="h-5 w-5 text-blue-400 mr-3" />
                                <span className="text-gray-300">DCA Strategy</span>
                              </div>
                              <Badge variant="secondary" className="bg-blue-600/20 text-blue-400">
                                Stable
                              </Badge>
                            </div>
                            <div className="flex items-center justify-between p-3 bg-gray-700/50 rounded-lg">
                              <div className="flex items-center">
                                <Activity className="h-5 w-5 text-purple-400 mr-3" />
                                <span className="text-gray-300">Trend Following</span>
                              </div>
                              <Badge variant="secondary" className="bg-purple-600/20 text-purple-400">
                                Advanced
                              </Badge>
                            </div>
                            <div className="flex items-center justify-between p-3 bg-gray-700/50 rounded-lg">
                              <div className="flex items-center">
                                <BarChart3 className="h-5 w-5 text-yellow-400 mr-3" />
                                <span className="text-gray-300">Mean Reversion</span>
                              </div>
                              <Badge variant="secondary" className="bg-yellow-600/20 text-yellow-400">
                                Statistical
                              </Badge>
                            </div>
                            <div className="flex items-center justify-between p-3 bg-gray-700/50 rounded-lg">
                              <div className="flex items-center">
                                <Zap className="h-5 w-5 text-red-400 mr-3" />
                                <span className="text-gray-300">Arbitrage</span>
                              </div>
                              <Badge variant="secondary" className="bg-red-600/20 text-red-400">
                                Pro
                              </Badge>
                            </div>
                            <div className="flex items-center justify-between p-3 bg-gray-700/50 rounded-lg">
                              <div className="flex items-center">
                                <Database className="h-5 w-5 text-indigo-400 mr-3" />
                                <span className="text-gray-300">Market Making</span>
                              </div>
                              <Badge variant="secondary" className="bg-indigo-600/20 text-indigo-400">
                                Expert
                              </Badge>
                            </div>
                            <div className="flex items-center justify-between p-3 bg-gray-700/50 rounded-lg">
                              <div className="flex items-center">
                                <MessageSquare className="h-5 w-5 text-pink-400 mr-3" />
                                <span className="text-gray-300">Sentiment-Based</span>
                              </div>
                              <Badge variant="secondary" className="bg-pink-600/20 text-pink-400">
                                AI-Powered
                              </Badge>
                            </div>
                            <div className="flex items-center justify-between p-3 bg-gray-700/50 rounded-lg">
                              <div className="flex items-center">
                                <Code className="h-5 w-5 text-cyan-400 mr-3" />
                                <span className="text-gray-300">ML Prediction</span>
                              </div>
                              <Badge variant="secondary" className="bg-cyan-600/20 text-cyan-400">
                                Cutting-Edge
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="space-y-6">
                        <div>
                          <h4 className="text-white font-semibold text-lg mb-3">Key Features</h4>
                          <ul className="space-y-3">
                            <li className="flex items-start">
                              <CheckCircle className="h-5 w-5 text-green-400 mr-3 mt-0.5" />
                              <div>
                                <div className="text-white font-medium">Machine Learning Integration</div>
                                <div className="text-gray-400 text-sm">Advanced AI models for market prediction</div>
                              </div>
                            </li>
                            <li className="flex items-start">
                              <CheckCircle className="h-5 w-5 text-green-400 mr-3 mt-0.5" />
                              <div>
                                <div className="text-white font-medium">Sentiment Analysis</div>
                                <div className="text-gray-400 text-sm">Multi-source market sentiment scoring</div>
                              </div>
                            </li>
                            <li className="flex items-start">
                              <CheckCircle className="h-5 w-5 text-green-400 mr-3 mt-0.5" />
                              <div>
                                <div className="text-white font-medium">Enterprise Risk Management</div>
                                <div className="text-gray-400 text-sm">Advanced stop-loss and portfolio protection</div>
                              </div>
                            </li>
                            <li className="flex items-start">
                              <CheckCircle className="h-5 w-5 text-green-400 mr-3 mt-0.5" />
                              <div>
                                <div className="text-white font-medium">Real-time Performance Monitoring</div>
                                <div className="text-gray-400 text-sm">15+ metrics and live strategy health</div>
                              </div>
                            </li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="analytics" className="mt-8">
                <Card className="bg-gray-800/50 border-gray-700">
                  <CardHeader>
                    <CardTitle className="text-white text-2xl flex items-center">
                      <BarChart3 className="mr-3 h-6 w-6 text-green-400" />
                      Advanced Market Analytics
                    </CardTitle>
                    <CardDescription className="text-gray-400 text-lg">
                      Comprehensive market analysis tools for informed decision making
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid md:grid-cols-2 gap-8">
                      <div className="space-y-6">
                        <div>
                          <h4 className="text-white font-semibold text-lg mb-3">Charting Tools</h4>
                          <div className="space-y-3">
                            <div className="flex items-center p-3 bg-gray-700/50 rounded-lg">
                              <Monitor className="h-5 w-5 text-blue-400 mr-3" />
                              <span className="text-gray-300">Real-time Price Charts</span>
                            </div>
                            <div className="flex items-center p-3 bg-gray-700/50 rounded-lg">
                              <Activity className="h-5 w-5 text-green-400 mr-3" />
                              <span className="text-gray-300">50+ Technical Indicators</span>
                            </div>
                            <div className="flex items-center p-3 bg-gray-700/50 rounded-lg">
                              <Database className="h-5 w-5 text-purple-400 mr-3" />
                              <span className="text-gray-300">Market Depth Analysis</span>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="space-y-6">
                        <div>
                          <h4 className="text-white font-semibold text-lg mb-3">Market Intelligence</h4>
                          <ul className="space-y-3">
                            <li className="flex items-start">
                              <CheckCircle className="h-5 w-5 text-green-400 mr-3 mt-0.5" />
                              <div>
                                <div className="text-white font-medium">Order Book Analysis</div>
                                <div className="text-gray-400 text-sm">Real-time liquidity tracking</div>
                              </div>
                            </li>
                            <li className="flex items-start">
                              <CheckCircle className="h-5 w-5 text-green-400 mr-3 mt-0.5" />
                              <div>
                                <div className="text-white font-medium">Price Alerts</div>
                                <div className="text-gray-400 text-sm">Custom notifications</div>
                              </div>
                            </li>
                            <li className="flex items-start">
                              <CheckCircle className="h-5 w-5 text-green-400 mr-3 mt-0.5" />
                              <div>
                                <div className="text-white font-medium">Market Sentiment</div>
                                <div className="text-gray-400 text-sm">AI-driven sentiment analysis</div>
                              </div>
                            </li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="portfolio" className="mt-8">
                <Card className="bg-gray-800/50 border-gray-700">
                  <CardHeader>
                    <CardTitle className="text-white text-2xl flex items-center">
                      <DollarSign className="mr-3 h-6 w-6 text-yellow-400" />
                      Portfolio Management
                    </CardTitle>
                    <CardDescription className="text-gray-400 text-lg">
                      Track and optimize your cryptocurrency portfolio performance
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid md:grid-cols-2 gap-8">
                      <div className="space-y-6">
                        <div>
                          <h4 className="text-white font-semibold text-lg mb-3">Tracking & Analysis</h4>
                          <div className="space-y-3">
                            <div className="flex items-center p-3 bg-gray-700/50 rounded-lg">
                              <TrendingUp className="h-5 w-5 text-green-400 mr-3" />
                              <span className="text-gray-300">Real-time Balance</span>
                            </div>
                            <div className="flex items-center p-3 bg-gray-700/50 rounded-lg">
                              <BarChart3 className="h-5 w-5 text-blue-400 mr-3" />
                              <span className="text-gray-300">P&L Analysis</span>
                            </div>
                            <div className="flex items-center p-3 bg-gray-700/50 rounded-lg">
                              <Target className="h-5 w-5 text-purple-400 mr-3" />
                              <span className="text-gray-300">Asset Allocation</span>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="space-y-6">
                        <div>
                          <h4 className="text-white font-semibold text-lg mb-3">Optimization Tools</h4>
                          <ul className="space-y-3">
                            <li className="flex items-start">
                              <CheckCircle className="h-5 w-5 text-green-400 mr-3 mt-0.5" />
                              <div>
                                <div className="text-white font-medium">Rebalancing Assistant</div>
                                <div className="text-gray-400 text-sm">Automated portfolio optimization</div>
                              </div>
                            </li>
                            <li className="flex items-start">
                              <CheckCircle className="h-5 w-5 text-green-400 mr-3 mt-0.5" />
                              <div>
                                <div className="text-white font-medium">Risk Assessment</div>
                                <div className="text-gray-400 text-sm">Advanced risk metrics</div>
                              </div>
                            </li>
                            <li className="flex items-start">
                              <CheckCircle className="h-5 w-5 text-green-400 mr-3 mt-0.5" />
                              <div>
                                <div className="text-white font-medium">Tax Reporting</div>
                                <div className="text-gray-400 text-sm">Automated tax calculations</div>
                              </div>
                            </li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="social" className="mt-8">
                <Card className="bg-gray-800/50 border-gray-700">
                  <CardHeader>
                    <CardTitle className="text-white text-2xl flex items-center">
                      <Users className="mr-3 h-6 w-6 text-purple-400" />
                      Social Trading
                    </CardTitle>
                    <CardDescription className="text-gray-400 text-lg">
                      Connect with traders and share strategies in our community
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid md:grid-cols-2 gap-8">
                      <div className="space-y-6">
                        <div>
                          <h4 className="text-white font-semibold text-lg mb-3">Community Features</h4>
                          <div className="space-y-3">
                            <div className="flex items-center p-3 bg-gray-700/50 rounded-lg">
                              <Users className="h-5 w-5 text-blue-400 mr-3" />
                              <span className="text-gray-300">Trader Profiles</span>
                            </div>
                            <div className="flex items-center p-3 bg-gray-700/50 rounded-lg">
                              <MessageSquare className="h-5 w-5 text-green-400 mr-3" />
                              <span className="text-gray-300">Strategy Sharing</span>
                            </div>
                            <div className="flex items-center p-3 bg-gray-700/50 rounded-lg">
                              <Award className="h-5 w-5 text-purple-400 mr-3" />
                              <span className="text-gray-300">Performance Rankings</span>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="space-y-6">
                        <div>
                          <h4 className="text-white font-semibold text-lg mb-3">Copy Trading</h4>
                          <ul className="space-y-3">
                            <li className="flex items-start">
                              <CheckCircle className="h-5 w-5 text-green-400 mr-3 mt-0.5" />
                              <div>
                                <div className="text-white font-medium">Follow Top Traders</div>
                                <div className="text-gray-400 text-sm">Copy successful strategies</div>
                              </div>
                            </li>
                            <li className="flex items-start">
                              <CheckCircle className="h-5 w-5 text-green-400 mr-3 mt-0.5" />
                              <div>
                                <div className="text-white font-medium">Auto-copy Trades</div>
                                <div className="text-gray-400 text-sm">Automated position copying</div>
                              </div>
                            </li>
                            <li className="flex items-start">
                              <CheckCircle className="h-5 w-5 text-green-400 mr-3 mt-0.5" />
                              <div>
                                <div className="text-white font-medium">Risk Controls</div>
                                <div className="text-gray-400 text-sm">Customizable risk parameters</div>
                              </div>
                            </li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-4 gap-8 text-center">
            <div className="group">
              <div className="text-4xl md:text-5xl font-bold text-blue-400 mb-2 group-hover:scale-110 transition-transform">
                $2.5B+
              </div>
              <div className="text-gray-300 text-lg">Trading Volume</div>
              <div className="text-gray-500 text-sm mt-1">Monthly</div>
            </div>
            <div className="group">
              <div className="text-4xl md:text-5xl font-bold text-green-400 mb-2 group-hover:scale-110 transition-transform">
                150K+
              </div>
              <div className="text-gray-300 text-lg">Active Traders</div>
              <div className="text-gray-500 text-sm mt-1">Worldwide</div>
            </div>
            <div className="group">
              <div className="text-4xl md:text-5xl font-bold text-purple-400 mb-2 group-hover:scale-110 transition-transform">
                99.9%
              </div>
              <div className="text-gray-300 text-lg">Uptime</div>
              <div className="text-gray-500 text-sm mt-1">SLA Guaranteed</div>
            </div>
            <div className="group">
              <div className="text-4xl md:text-5xl font-bold text-yellow-400 mb-2 group-hover:scale-110 transition-transform">
                24/7
              </div>
              <div className="text-gray-300 text-lg">Support</div>
              <div className="text-gray-500 text-sm mt-1">Expert Team</div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section id="testimonials" className="py-20 bg-black/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <Badge variant="secondary" className="mb-4 bg-gray-800 text-gray-300">
              Trader Success Stories
            </Badge>
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
              What Our Traders Say
            </h2>
            <p className="text-xl text-gray-400 max-w-3xl mx-auto">
              Join thousands of successful traders who have transformed their trading experience
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            <Card className="bg-gray-800/50 border-gray-700 hover:border-blue-500 transition-all duration-300">
              <CardContent className="p-6">
                <div className="flex items-center mb-4">
                  <div className="flex text-yellow-400">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                </div>
                <p className="text-gray-300 mb-6 italic">
                  "TradeBitcoin has completely transformed my trading strategy. The AI bots have increased my profitability by 40% in just 3 months."
                </p>
                <div className="flex items-center">
                  <div className="h-10 w-10 bg-blue-600 rounded-full flex items-center justify-center mr-3">
                    <span className="text-white font-semibold text-sm">JD</span>
                  </div>
                  <div>
                    <div className="text-white font-semibold">John Davis</div>
                    <div className="text-gray-400 text-sm">Professional Trader</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gray-800/50 border-gray-700 hover:border-green-500 transition-all duration-300">
              <CardContent className="p-6">
                <div className="flex items-center mb-4">
                  <div className="flex text-yellow-400">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                </div>
                <p className="text-gray-300 mb-6 italic">
                  "The analytics tools are incredible. Real-time market data and advanced charting have given me insights I never had before."
                </p>
                <div className="flex items-center">
                  <div className="h-10 w-10 bg-green-600 rounded-full flex items-center justify-center mr-3">
                    <span className="text-white font-semibold text-sm">SM</span>
                  </div>
                  <div>
                    <div className="text-white font-semibold">Sarah Martinez</div>
                    <div className="text-gray-400 text-sm">Day Trader</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gray-800/50 border-gray-700 hover:border-purple-500 transition-all duration-300">
              <CardContent className="p-6">
                <div className="flex items-center mb-4">
                  <div className="flex text-yellow-400">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                </div>
                <p className="text-gray-300 mb-6 italic">
                  "As an institutional trader, I need reliability and speed. TradeBitcoin delivers both with exceptional security and support."
                </p>
                <div className="flex items-center">
                  <div className="h-10 w-10 bg-purple-600 rounded-full flex items-center justify-center mr-3">
                    <span className="text-white font-semibold text-sm">MR</span>
                  </div>
                  <div>
                    <div className="text-white font-semibold">Michael Rodriguez</div>
                    <div className="text-gray-400 text-sm">Institutional Trader</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <Badge variant="secondary" className="mb-4 bg-gray-800 text-gray-300">
              Simple, Transparent Pricing
            </Badge>
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
              Choose Your Trading Plan
            </h2>
            <p className="text-xl text-gray-400 max-w-3xl mx-auto">
              From beginners to institutional traders, we have the right solution for everyone
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {/* Starter Plan */}
            <Card className="bg-gray-800/50 border-gray-700 relative hover:border-blue-500 transition-all duration-300">
              <CardHeader className="text-center">
                <div className="flex justify-center mb-4">
                  <div className="h-12 w-12 bg-blue-600 rounded-full flex items-center justify-center">
                    <span className="text-white font-bold text-xl">$</span>
                  </div>
                </div>
                <CardTitle className="text-white text-2xl">Starter</CardTitle>
                <CardDescription className="text-gray-400">
                  Perfect for beginners and casual traders
                </CardDescription>
                <div className="mt-4">
                  <span className="text-4xl font-bold text-white">$29</span>
                  <span className="text-gray-400">/month</span>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-3">
                  <li className="flex items-center text-gray-300">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-3" />
                    Real-time market data
                  </li>
                  <li className="flex items-center text-gray-300">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-3" />
                    Basic trading interface
                  </li>
                  <li className="flex items-center text-gray-300">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-3" />
                    Portfolio tracking
                  </li>
                  <li className="flex items-center text-gray-300">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-3" />
                    1 trading bot
                  </li>
                  <li className="flex items-center text-gray-300">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-3" />
                    Mobile trading app
                  </li>
                  <li className="flex items-center text-gray-300">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-3" />
                    Email support
                  </li>
                </ul>
                <Button asChild variant="outline" className="w-full border-gray-600 hover:border-gray-500">
                  <Link href="/login">Get Started</Link>
                </Button>
              </CardContent>
            </Card>

            {/* Professional Plan */}
            <Card className="bg-gray-800/50 border-orange-500 relative ring-2 ring-orange-500 hover:ring-orange-400 transition-all duration-300">
              <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                <Badge className="bg-orange-500 text-white px-4 py-2">
                  Most Popular
                </Badge>
              </div>
              <CardHeader className="text-center">
                <div className="flex justify-center mb-4">
                  <div className="h-12 w-12 bg-green-600 rounded-full flex items-center justify-center">
                    <TrendingUp className="h-6 w-6 text-white" />
                  </div>
                </div>
                <CardTitle className="text-white text-2xl">Professional</CardTitle>
                <CardDescription className="text-gray-400">
                  For serious traders and active investors
                </CardDescription>
                <div className="mt-4">
                  <span className="text-4xl font-bold text-white">$99</span>
                  <span className="text-gray-400">/month</span>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-3">
                  <li className="flex items-center text-gray-300">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-3" />
                    Everything in Starter
                  </li>
                  <li className="flex items-center text-gray-300">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-3" />
                    5 trading bots
                  </li>
                  <li className="flex items-center text-gray-300">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-3" />
                    Advanced charting
                  </li>
                  <li className="flex items-center text-gray-300">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-3" />
                    API access
                  </li>
                  <li className="flex items-center text-gray-300">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-3" />
                    Backtesting engine
                  </li>
                  <li className="flex items-center text-gray-300">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-3" />
                    Priority support
                  </li>
                </ul>
                <Button asChild className="w-full bg-orange-500 hover:bg-orange-600">
                  <Link href="/login">Start Free Trial</Link>
                </Button>
              </CardContent>
            </Card>

            {/* Enterprise Plan */}
            <Card className="bg-gray-800/50 border-gray-700 relative hover:border-purple-500 transition-all duration-300">
              <CardHeader className="text-center">
                <div className="flex justify-center mb-4">
                  <div className="h-12 w-12 bg-purple-600 rounded-full flex items-center justify-center">
                    <Crown className="h-6 w-6 text-white" />
                  </div>
                </div>
                <CardTitle className="text-white text-2xl">Enterprise</CardTitle>
                <CardDescription className="text-gray-400">
                  For institutions and high-volume traders
                </CardDescription>
                <div className="mt-4">
                  <span className="text-4xl font-bold text-white">$299</span>
                  <span className="text-gray-400">/month</span>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-3">
                  <li className="flex items-center text-gray-300">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-3" />
                    Everything in Professional
                  </li>
                  <li className="flex items-center text-gray-300">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-3" />
                    Unlimited trading bots
                  </li>
                  <li className="flex items-center text-gray-300">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-3" />
                    Full API access
                  </li>
                  <li className="flex items-center text-gray-300">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-3" />
                    Custom bot development
                  </li>
                  <li className="flex items-center text-gray-300">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-3" />
                    24/7 dedicated support
                  </li>
                  <li className="flex items-center text-gray-300">
                    <CheckCircle className="h-4 w-4 text-green-400 mr-3" />
                    15+ exchanges
                  </li>
                </ul>
                <Button asChild variant="outline" className="w-full border-gray-600 hover:border-gray-500">
                  <Link href="/contact">Contact Sales</Link>
                </Button>
              </CardContent>
            </Card>
          </div>

          <div className="text-center mt-12">
            <p className="text-gray-400 mb-4">
              All plans include a 14-day free trial • No credit card required
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Badge variant="secondary" className="bg-green-100 text-green-800">
                Save 20% with annual billing
              </Badge>
              <Link href="/pricing" className="text-blue-400 hover:text-blue-300 underline">
                View detailed pricing →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA Section */}
      <section className="py-20 bg-gradient-to-r from-blue-600/20 to-purple-600/20">
        <div className="container mx-auto px-4 text-center">
          <div className="max-w-4xl mx-auto">
            <Badge variant="secondary" className="mb-4 bg-gray-800 text-gray-300">
              Ready to Get Started?
            </Badge>
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
              Join Thousands of Successful Traders
            </h2>
            <p className="text-xl text-gray-300 mb-8">
              Start your free 14-day trial today. No credit card required. Cancel anytime.
            </p>
            <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
              <Button asChild size="lg" className="bg-blue-600 hover:bg-blue-700 text-lg px-8 py-4 h-auto group">
                <Link href="/login">
                  Start Free Trial
                  <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="text-lg px-8 py-4 h-auto border-gray-600 hover:border-gray-500">
                <Link href="/contact">Schedule Demo</Link>
              </Button>
            </div>
            
            <div className="mt-12 flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-8 text-gray-400">
              <div className="flex items-center space-x-2">
                <Shield className="h-5 w-5 text-green-400" />
                <span>14-Day Free Trial</span>
              </div>
              <div className="flex items-center space-x-2">
                <Lock className="h-5 w-5 text-blue-400" />
                <span>No Credit Card Required</span>
              </div>
              <div className="flex items-center space-x-2">
                <Heart className="h-5 w-5 text-red-400" />
                <span>Cancel Anytime</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 border-t border-gray-800 py-12">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <div className="h-8 w-8 bg-blue-600 rounded-lg flex items-center justify-center">
                  <BarChart3 className="h-5 w-5 text-white" />
                </div>
                <span className="text-white font-bold text-xl">TradeBitcoin</span>
              </div>
              <p className="text-gray-400 text-sm">
                Advanced cryptocurrency trading platform powered by AI and machine learning.
              </p>
            </div>
            
            <div>
              <h3 className="text-white font-semibold mb-4">Product</h3>
              <ul className="space-y-2 text-gray-400 text-sm">
                <li><Link href="#features" className="hover:text-white transition-colors">Features</Link></li>
                <li><Link href="#pricing" className="hover:text-white transition-colors">Pricing</Link></li>
                <li><Link href="#demo" className="hover:text-white transition-colors">Demo</Link></li>
                <li className="relative group">
                  <Link href="/api-page" className="hover:text-white transition-colors flex items-center">
                    API
                    <ChevronDown className="ml-1 h-4 w-4" />
                  </Link>
                  <div className="absolute left-0 mt-2 w-64 bg-gray-800 border border-gray-700 rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                    <div className="p-2">
                      <Link href="/api-page" className="block px-3 py-2 text-sm text-gray-300 hover:bg-gray-700 hover:text-white rounded">
                        API Overview
                      </Link>
                      <Link href="/swagger" className="block px-3 py-2 text-sm text-gray-300 hover:bg-gray-700 hover:text-white rounded">
                        Swagger UI
                      </Link>
                      <Link href="/api-docs" className="block px-3 py-2 text-sm text-gray-300 hover:bg-gray-700 hover:text-white rounded">
                        API Documentation
                      </Link>
                      <Link href="/api-reference" className="block px-3 py-2 text-sm text-gray-300 hover:bg-gray-700 hover:text-white rounded">
                        API Reference
                      </Link>
                      <Link href="/swagger" className="block px-3 py-2 text-sm text-gray-300 hover:bg-gray-700 hover:text-white rounded">
                        OpenAPI Spec
                      </Link>
                    </div>
                  </div>
                </li>
              </ul>
            </div>
            
            <div>
              <h3 className="text-white font-semibold mb-4">Company</h3>
              <ul className="space-y-2 text-gray-400 text-sm">
                <li><Link href="/about" className="hover:text-white transition-colors">About</Link></li>
                <li><Link href="/blog" className="hover:text-white transition-colors">Blog</Link></li>
                <li><Link href="/careers" className="hover:text-white transition-colors">Careers</Link></li>
                <li><Link href="/contact" className="hover:text-white transition-colors">Contact</Link></li>
              </ul>
            </div>
            
            <div>
              <h3 className="text-white font-semibold mb-4">Legal</h3>
              <ul className="space-y-2 text-gray-400 text-sm">
                <li><Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
                <li><Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link></li>
                <li><Link href="/features" className="hover:text-white transition-colors">Security</Link></li>
                <li><Link href="/terms" className="hover:text-white transition-colors">Compliance</Link></li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-gray-800 pt-8 flex flex-col md:flex-row justify-between items-center">
            <p className="text-gray-400 text-sm mb-4 md:mb-0">
              © 2024 TradeBitcoin. All rights reserved.
            </p>
            <div className="flex space-x-6">
              <Link href="#" className="text-gray-400 hover:text-white transition-colors">
                <Twitter className="h-5 w-5" />
              </Link>
              <Link href="#" className="text-gray-400 hover:text-white transition-colors">
                <Linkedin className="h-5 w-5" />
              </Link>
              <Link href="#" className="text-gray-400 hover:text-white transition-colors">
                <Github className="h-5 w-5" />
              </Link>
              <Link href="#" className="text-gray-400 hover:text-white transition-colors">
                <MessageSquare className="h-5 w-5" />
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}