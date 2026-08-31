import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createRealTimeAnalyticsEngine } from '@/lib/analytics/real-time-analytics'

// Default analytics configuration
const defaultConfig = {
  symbols: ['BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'ADAUSDT', 'SOLUSDT'],
  updateInterval: 5000, // 5 seconds
  sentimentSources: {
    socialMedia: true,
    news: true,
    onChain: true,
    technical: true,
    marketData: true
  },
  volumeAnalysis: {
    enableVolumeProfile: true,
    enableAnomalyDetection: true,
    largeTransactionThreshold: 100000
  },
  volatilityAnalysis: {
    enableGarch: true,
    enableVolatilitySurface: true,
    enableRiskMetrics: true
  },
  predictiveAnalysis: {
    enablePricePrediction: true,
    enableVolumePrediction: true,
    enableRiskAssessment: true,
    modelConfidenceThreshold: 0.7
  },
  cacheTTL: 10000 // 10 seconds
}

// Global analytics instance
let analyticsEngine: any = null

// Input validation schemas
const SentimentQuerySchema = z.object({
  symbol: z.string().min(1, 'Symbol is required'),
  includeIndicators: z.boolean().default(true),
  includeTrends: z.boolean().default(true)
})

const VolumeAnalyticsQuerySchema = z.object({
  symbol: z.string().min(1, 'Symbol is required'),
  includeProfile: z.boolean().default(true),
  includeAnomalies: z.boolean().default(true),
  includeInsights: z.boolean().default(true)
})

const VolatilityAnalyticsQuerySchema = z.object({
  symbol: z.string().min(1, 'Symbol is required'),
  includeForecast: z.boolean().default(true),
  includeRiskMetrics: z.boolean().default(true),
  includeSurface: z.boolean().default(false)
})

const TechnicalIndicatorsQuerySchema = z.object({
  symbol: z.string().min(1, 'Symbol is required'),
  includeTrend: z.boolean().default(true),
  includeMomentum: z.boolean().default(true),
  includeVolatility: z.boolean().default(true),
  includeVolume: z.boolean().default(true),
  includeSignals: z.boolean().default(true)
})

const PredictiveAnalyticsQuerySchema = z.object({
  symbol: z.string().min(1, 'Symbol is required'),
  includePricePrediction: z.boolean().default(true),
  includeVolumePrediction: z.boolean().default(true),
  includeVolatilityPrediction: z.boolean().default(true),
  includeRiskAssessment: z.boolean().default(true),
  includeAIInsights: z.boolean().default(true)
})

const AllAnalyticsQuerySchema = z.object({
  symbol: z.string().min(1, 'Symbol is required'),
  includeSentiment: z.boolean().default(true),
  includeVolumeAnalytics: z.boolean().default(true),
  includeVolatilityAnalytics: z.boolean().default(true),
  includeTechnicalIndicators: z.boolean().default(true),
  includePredictiveAnalytics: z.boolean().default(true)
})

const MultiSymbolAnalyticsSchema = z.object({
  symbols: z.array(z.string().min(1)).min(1, 'At least one symbol is required'),
  analyticsTypes: z.array(z.enum(['sentiment', 'volume', 'volatility', 'technical', 'predictive'])).default(['sentiment', 'volume', 'volatility', 'technical', 'predictive'])
})

const ConfigUpdateSchema = z.object({
  symbols: z.array(z.string()).optional(),
  updateInterval: z.number().positive().optional(),
  sentimentSources: z.object({
    socialMedia: z.boolean().optional(),
    news: z.boolean().optional(),
    onChain: z.boolean().optional(),
    technical: z.boolean().optional(),
    marketData: z.boolean().optional()
  }).optional(),
  volumeAnalysis: z.object({
    enableVolumeProfile: z.boolean().optional(),
    enableAnomalyDetection: z.boolean().optional(),
    largeTransactionThreshold: z.number().optional()
  }).optional(),
  volatilityAnalysis: z.object({
    enableGarch: z.boolean().optional(),
    enableVolatilitySurface: z.boolean().optional(),
    enableRiskMetrics: z.boolean().optional()
  }).optional(),
  predictiveAnalysis: z.object({
    enablePricePrediction: z.boolean().optional(),
    enableVolumePrediction: z.boolean().optional(),
    enableRiskAssessment: z.boolean().optional(),
    modelConfidenceThreshold: z.number().optional()
  }).optional(),
  cacheTTL: z.number().positive().optional()
})

const SymbolManagementSchema = z.object({
  action: z.enum(['add', 'remove']),
  symbol: z.string().min(1, 'Symbol is required')
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { action, data } = body

    if (!action || !data) {
      return NextResponse.json(
        { error: 'Action and data are required' },
        { status: 400 }
      )
    }

    // Initialize analytics engine if not exists
    if (!analyticsEngine) {
      analyticsEngine = createRealTimeAnalyticsEngine(defaultConfig)
    }

    switch (action) {
      case 'get_sentiment':
        return await handleGetSentiment(data)
      
      case 'get_volume_analytics':
        return await handleGetVolumeAnalytics(data)
      
      case 'get_volatility_analytics':
        return await handleGetVolatilityAnalytics(data)
      
      case 'get_technical_indicators':
        return await handleGetTechnicalIndicators(data)
      
      case 'get_predictive_analytics':
        return await handleGetPredictiveAnalytics(data)
      
      case 'get_all_analytics':
        return await handleGetAllAnalytics(data)
      
      case 'get_multi_symbol_analytics':
        return await handleGetMultiSymbolAnalytics(data)
      
      case 'update_config':
        return await handleUpdateConfig(data)
      
      case 'manage_symbol':
        return await handleManageSymbol(data)
      
      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        )
    }
  } catch (error) {
    console.error('Analytics API error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    )
  }
}

async function handleGetSentiment(data: unknown) {
  const validatedData = SentimentQuerySchema.parse(data)
  
  const sentiment = analyticsEngine.getSentiment(validatedData.symbol)
  
  if (!sentiment) {
    return NextResponse.json(
      { error: 'Sentiment data not found for symbol' },
      { status: 404 }
    )
  }

  const response: any = {
    symbol: sentiment.symbol,
    timestamp: sentiment.timestamp,
    overallSentiment: sentiment.overallSentiment,
    sentimentScore: sentiment.sentimentScore,
    confidence: sentiment.confidence,
    sources: sentiment.sources
  }

  if (validatedData.includeIndicators) {
    response.indicators = sentiment.indicators
  }

  if (validatedData.includeTrends) {
    response.trends = sentiment.trends
  }

  return NextResponse.json({
    success: true,
    data: response,
    timestamp: new Date().toISOString()
  })
}

async function handleGetVolumeAnalytics(data: unknown) {
  const validatedData = VolumeAnalyticsQuerySchema.parse(data)
  
  const volumeAnalytics = analyticsEngine.getVolumeAnalytics(validatedData.symbol)
  
  if (!volumeAnalytics) {
    return NextResponse.json(
      { error: 'Volume analytics data not found for symbol' },
      { status: 404 }
    )
  }

  const response: any = {
    symbol: volumeAnalytics.symbol,
    timestamp: volumeAnalytics.timestamp,
    currentVolume: volumeAnalytics.currentVolume,
    volume24h: volumeAnalytics.volume24h,
    volumeChange24h: volumeAnalytics.volumeChange24h,
    volumeChangePercent24h: volumeAnalytics.volumeChangePercent24h,
    averageVolume7d: volumeAnalytics.averageVolume7d,
    volumeVsAverage: volumeAnalytics.volumeVsAverage,
    buySellRatio: volumeAnalytics.buySellRatio,
    largeTransactions: volumeAnalytics.largeTransactions
  }

  if (validatedData.includeProfile) {
    response.volumeProfile = volumeAnalytics.volumeProfile
  }

  if (validatedData.includeAnomalies) {
    response.volumeAnomalies = volumeAnalytics.volumeAnomalies
  }

  if (validatedData.includeInsights) {
    response.insights = volumeAnalytics.insights
  }

  return NextResponse.json({
    success: true,
    data: response,
    timestamp: new Date().toISOString()
  })
}

async function handleGetVolatilityAnalytics(data: unknown) {
  const validatedData = VolatilityAnalyticsQuerySchema.parse(data)
  
  const volatilityAnalytics = analyticsEngine.getVolatilityAnalytics(validatedData.symbol)
  
  if (!volatilityAnalytics) {
    return NextResponse.json(
      { error: 'Volatility analytics data not found for symbol' },
      { status: 404 }
    )
  }

  const response: any = {
    symbol: volatilityAnalytics.symbol,
    timestamp: volatilityAnalytics.timestamp,
    currentVolatility: volatilityAnalytics.currentVolatility,
    volatility24h: volatilityAnalytics.volatility24h,
    volatility7d: volatilityAnalytics.volatility7d,
    volatility30d: volatilityAnalytics.volatility30d,
    impliedVolatility: volatilityAnalytics.impliedVolatility,
    historicalVolatility: volatilityAnalytics.historicalVolatility,
    volatilityPercentile: volatilityAnalytics.volatilityPercentile,
    volatilityRegime: volatilityAnalytics.volatilityRegime
  }

  if (validatedData.includeForecast) {
    response.garchForecast = volatilityAnalytics.garchForecast
  }

  if (validatedData.includeRiskMetrics) {
    response.riskMetrics = volatilityAnalytics.riskMetrics
  }

  if (validatedData.includeSurface) {
    response.volatilitySurface = volatilityAnalytics.volatilitySurface
  }

  return NextResponse.json({
    success: true,
    data: response,
    timestamp: new Date().toISOString()
  })
}

async function handleGetTechnicalIndicators(data: unknown) {
  const validatedData = TechnicalIndicatorsQuerySchema.parse(data)
  
  const technicalIndicators = analyticsEngine.getTechnicalIndicators(validatedData.symbol)
  
  if (!technicalIndicators) {
    return NextResponse.json(
      { error: 'Technical indicators data not found for symbol' },
      { status: 404 }
    )
  }

  const response: any = {
    symbol: technicalIndicators.symbol,
    timestamp: technicalIndicators.timestamp
  }

  if (validatedData.includeTrend) {
    response.trend = technicalIndicators.trend
  }

  if (validatedData.includeMomentum) {
    response.momentum = technicalIndicators.momentum
  }

  if (validatedData.includeVolatility) {
    response.volatility = technicalIndicators.volatility
  }

  if (validatedData.includeVolume) {
    response.volume = technicalIndicators.volume
  }

  if (validatedData.includeSignals) {
    response.signals = technicalIndicators.signals
  }

  return NextResponse.json({
    success: true,
    data: response,
    timestamp: new Date().toISOString()
  })
}

async function handleGetPredictiveAnalytics(data: unknown) {
  const validatedData = PredictiveAnalyticsQuerySchema.parse(data)
  
  const predictiveAnalytics = analyticsEngine.getPredictiveAnalytics(validatedData.symbol)
  
  if (!predictiveAnalytics) {
    return NextResponse.json(
      { error: 'Predictive analytics data not found for symbol' },
      { status: 404 }
    )
  }

  const response: any = {
    symbol: predictiveAnalytics.symbol,
    timestamp: predictiveAnalytics.timestamp,
    marketRegime: predictiveAnalytics.marketRegime
  }

  if (validatedData.includePricePrediction) {
    response.pricePrediction = predictiveAnalytics.pricePrediction
  }

  if (validatedData.includeVolumePrediction) {
    response.volumePrediction = predictiveAnalytics.volumePrediction
  }

  if (validatedData.includeVolatilityPrediction) {
    response.volatilityPrediction = predictiveAnalytics.volatilityPrediction
  }

  if (validatedData.includeRiskAssessment) {
    response.riskAssessment = predictiveAnalytics.riskAssessment
  }

  if (validatedData.includeAIInsights) {
    response.aiInsights = predictiveAnalytics.aiInsights
  }

  return NextResponse.json({
    success: true,
    data: response,
    timestamp: new Date().toISOString()
  })
}

async function handleGetAllAnalytics(data: unknown) {
  const validatedData = AllAnalyticsQuerySchema.parse(data)
  
  const allAnalytics = analyticsEngine.getAllAnalytics(validatedData.symbol)
  
  if (!allAnalytics) {
    return NextResponse.json(
      { error: 'Analytics data not found for symbol' },
      { status: 404 }
    )
  }

  const response: any = {
    symbol: validatedData.symbol,
    timestamp: new Date().toISOString()
  }

  if (validatedData.includeSentiment && allAnalytics.sentiment) {
    response.sentiment = allAnalytics.sentiment
  }

  if (validatedData.includeVolumeAnalytics && allAnalytics.volumeAnalytics) {
    response.volumeAnalytics = allAnalytics.volumeAnalytics
  }

  if (validatedData.includeVolatilityAnalytics && allAnalytics.volatilityAnalytics) {
    response.volatilityAnalytics = allAnalytics.volatilityAnalytics
  }

  if (validatedData.includeTechnicalIndicators && allAnalytics.technicalIndicators) {
    response.technicalIndicators = allAnalytics.technicalIndicators
  }

  if (validatedData.includePredictiveAnalytics && allAnalytics.predictiveAnalytics) {
    response.predictiveAnalytics = allAnalytics.predictiveAnalytics
  }

  return NextResponse.json({
    success: true,
    data: response,
    timestamp: new Date().toISOString()
  })
}

async function handleGetMultiSymbolAnalytics(data: unknown) {
  const validatedData = MultiSymbolAnalyticsSchema.parse(data)
  
  const response: any = {}
  
  for (const symbol of validatedData.symbols) {
    const allAnalytics = analyticsEngine.getAllAnalytics(symbol)
    if (allAnalytics) {
      response[symbol] = {}
      
      for (const analyticsType of validatedData.analyticsTypes) {
        switch (analyticsType) {
          case 'sentiment':
            if (allAnalytics.sentiment) {
              response[symbol].sentiment = allAnalytics.sentiment
            }
            break
          case 'volume':
            if (allAnalytics.volumeAnalytics) {
              response[symbol].volumeAnalytics = allAnalytics.volumeAnalytics
            }
            break
          case 'volatility':
            if (allAnalytics.volatilityAnalytics) {
              response[symbol].volatilityAnalytics = allAnalytics.volatilityAnalytics
            }
            break
          case 'technical':
            if (allAnalytics.technicalIndicators) {
              response[symbol].technicalIndicators = allAnalytics.technicalIndicators
            }
            break
          case 'predictive':
            if (allAnalytics.predictiveAnalytics) {
              response[symbol].predictiveAnalytics = allAnalytics.predictiveAnalytics
            }
            break
        }
      }
    }
  }

  return NextResponse.json({
    success: true,
    data: {
      analytics: response,
      symbols: validatedData.symbols,
      analyticsTypes: validatedData.analyticsTypes,
      totalSymbols: validatedData.symbols.length,
      timestamp: new Date().toISOString()
    }
  })
}

async function handleUpdateConfig(data: unknown) {
  const validatedData = ConfigUpdateSchema.parse(data)
  
  analyticsEngine.updateConfig(validatedData)

  return NextResponse.json({
    success: true,
    data: {
      message: 'Analytics configuration updated successfully',
      updatedConfig: validatedData,
      timestamp: new Date().toISOString()
    }
  })
}

async function handleManageSymbol(data: unknown) {
  const validatedData = SymbolManagementSchema.parse(data)
  
  switch (validatedData.action) {
    case 'add':
      analyticsEngine.addSymbol(validatedData.symbol)
      break
    case 'remove':
      analyticsEngine.removeSymbol(validatedData.symbol)
      break
  }

  return NextResponse.json({
    success: true,
    data: {
      message: `Symbol ${validatedData.action}ed successfully`,
      action: validatedData.action,
      symbol: validatedData.symbol,
      timestamp: new Date().toISOString()
    }
  })
}

export async function GET() {
  // Initialize analytics engine if not exists
  if (!analyticsEngine) {
    analyticsEngine = createRealTimeAnalyticsEngine(defaultConfig)
  }

  return NextResponse.json({
    success: true,
    message: 'Real-time Analytics API',
    version: '1.0.0',
    endpoints: {
      'POST /api/analytics': {
        actions: [
          'get_sentiment',
          'get_volume_analytics',
          'get_volatility_analytics',
          'get_technical_indicators',
          'get_predictive_analytics',
          'get_all_analytics',
          'get_multi_symbol_analytics',
          'update_config',
          'manage_symbol'
        ]
      }
    },
    features: [
      'Real-time sentiment analysis',
      'Volume analytics with anomaly detection',
      'Volatility modeling and forecasting',
      'Technical indicators calculation',
      'Predictive analytics and AI insights',
      'Multi-symbol support',
      'Configurable analysis parameters',
      'WebSocket support for real-time updates'
    ],
    analyticsTypes: [
      'sentiment',
      'volume',
      'volatility',
      'technical',
      'predictive'
    ],
    supportedSymbols: defaultConfig.symbols,
    configuration: defaultConfig,
    documentation: 'See API documentation for detailed request/response formats'
  })
}