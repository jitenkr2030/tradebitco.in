import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createMarketDataAggregator } from '@/lib/market-data/aggregator'
import { withCache, CacheInvalidator } from '@/lib/cache/cache-middleware'

// Default aggregation configuration
const defaultConfig = {
  symbols: ['BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'ADAUSDT', 'SOLUSDT'],
  updateInterval: 1000, // 1 second
  priceTolerance: 0.001, // 0.1%
  volumeWeight: 0.4,
  latencyWeight: 0.3,
  reliabilityWeight: 0.3,
  enableArbitrageDetection: true,
  enableLiquidityAnalysis: true,
  enableVolatilityCalculation: true,
  cacheTTL: 5000 // 5 seconds
}

// Global aggregator instance
let aggregator: any = null

// Input validation schemas
const MarketDataQuerySchema = z.object({
  symbol: z.string().min(1, 'Symbol is required'),
  exchange: z.string().optional(),
  includeOrderBook: z.boolean().default(true),
  includeTrades: z.boolean().default(true),
  includeMetrics: z.boolean().default(true)
})

const AllMarketDataSchema = z.object({
  symbols: z.array(z.string()).optional(),
  includeOrderBook: z.boolean().default(false),
  includeTrades: z.boolean().default(false),
  includeMetrics: z.boolean().default(false)
})

const ArbitrageQuerySchema = z.object({
  symbol: z.string().optional(),
  minSpread: z.number().min(0).default(0.001),
  minConfidence: z.number().min(0).max(1).default(0.8)
})

const ExchangeStatusSchema = z.object({})

const ConfigUpdateSchema = z.object({
  symbols: z.array(z.string()).optional(),
  updateInterval: z.number().positive().optional(),
  priceTolerance: z.number().min(0).optional(),
  volumeWeight: z.number().min(0).max(1).optional(),
  latencyWeight: z.number().min(0).max(1).optional(),
  reliabilityWeight: z.number().min(0).max(1).optional(),
  enableArbitrageDetection: z.boolean().optional(),
  enableLiquidityAnalysis: z.boolean().optional(),
  enableVolatilityCalculation: z.boolean().optional(),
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

    // Initialize aggregator if not exists
    if (!aggregator) {
      aggregator = createMarketDataAggregator(defaultConfig)
    }

    switch (action) {
      case 'get_market_data':
        return handleGetMarketData(data)
      
      case 'get_all_market_data':
        return handleGetAllMarketData(data)
      
      case 'get_arbitrage_opportunities':
        return handleGetArbitrageOpportunities(data)
      
      case 'get_exchange_status':
        return handleGetExchangeStatus(data)
      
      case 'update_config':
        return handleUpdateConfig(data)
      
      case 'manage_symbol':
        return handleManageSymbol(data)
      
      case 'get_exchange_data':
        return handleGetExchangeData(data)
      
      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        )
    }
  } catch (error) {
    console.error('Market Data API error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    )
  }
}

async function handleGetMarketData(data: unknown) {
  const validatedData = MarketDataQuerySchema.parse(data)
  
  // Generate cache key based on request parameters
  const cacheKey = `market:${validatedData.symbol}:${JSON.stringify({
    includeOrderBook: validatedData.includeOrderBook,
    includeTrades: validatedData.includeTrades,
    includeMetrics: validatedData.includeMetrics,
    exchange: validatedData.exchange
  })}`
  
  // Try to get from cache first
  const handler = withCache(async () => {
    const marketData = aggregator.getMarketData(validatedData.symbol)
    
    if (!marketData) {
      throw new Error('Market data not found for symbol')
    }

    // Filter response based on include flags
    const response: any = {
      symbol: marketData.symbol,
      timestamp: marketData.timestamp,
      aggregatedPrice: marketData.aggregatedPrice,
      weightedPrice: marketData.weightedPrice,
      volumeWeightedPrice: marketData.volumeWeightedPrice,
      medianPrice: marketData.medianPrice,
      priceSpread: marketData.priceSpread,
      liquidityScore: marketData.liquidityScore,
      exchangeCount: marketData.exchangeCount,
      exchanges: marketData.exchanges
    }

    if (validatedData.includeOrderBook) {
      response.orderBook = marketData.orderBook
    }

    if (validatedData.includeTrades) {
      response.recentTrades = marketData.recentTrades
    }

    if (validatedData.includeMetrics) {
      response.metrics = marketData.metrics
    }

    return NextResponse.json({
      success: true,
      data: response,
      timestamp: new Date().toISOString()
    })
  }, {
    ttl: 10, // Cache for 10 seconds for market data
    keyPrefix: 'market-data',
    varyBy: ['url', 'method']
  })

  // Create a mock request for the cache handler
  const mockRequest = new Request(`http://localhost/api/market-data?symbol=${validatedData.symbol}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
  })

  const cached = await handler(mockRequest as NextRequest)

  return cached
}

async function handleGetAllMarketData(data: unknown) {
  const validatedData = AllMarketDataSchema.parse(data)
  
  const allMarketData = aggregator.getAllMarketData()
  let symbols = Array.from(allMarketData.keys()) as string[]
  
  if (validatedData.symbols && Array.isArray(validatedData.symbols)) {
    const symbolsArray = validatedData.symbols as string[]
    symbols = symbols.filter(symbol => symbolsArray.includes(symbol))
  }

  const response: any = {}
  
  symbols.forEach(symbol => {
    const marketData = allMarketData.get(symbol)!
    response[symbol] = {
      symbol: marketData.symbol,
      timestamp: marketData.timestamp,
      aggregatedPrice: marketData.aggregatedPrice,
      weightedPrice: marketData.weightedPrice,
      volumeWeightedPrice: marketData.volumeWeightedPrice,
      medianPrice: marketData.medianPrice,
      priceSpread: marketData.priceSpread,
      liquidityScore: marketData.liquidityScore,
      exchangeCount: marketData.exchangeCount,
      exchanges: marketData.exchanges
    }

    if (validatedData.includeOrderBook) {
      response[symbol].orderBook = marketData.orderBook
    }

    if (validatedData.includeTrades) {
      response[symbol].recentTrades = marketData.recentTrades
    }

    if (validatedData.includeMetrics) {
      response[symbol].metrics = marketData.metrics
    }
  })

  return NextResponse.json({
    success: true,
    data: {
      marketData: response,
      symbols: symbols,
      totalSymbols: symbols.length,
      timestamp: new Date().toISOString()
    }
  })
}

async function handleGetArbitrageOpportunities(data: unknown) {
  const validatedData = ArbitrageQuerySchema.parse(data)
  
  let opportunities = aggregator.getArbitrageOpportunities()
  
  // Filter by symbol if specified
  if (validatedData.symbol) {
    opportunities = opportunities.filter(opp => opp.symbol === validatedData.symbol)
  }
  
  // Filter by minimum spread
  opportunities = opportunities.filter(opp => opp.spreadPercent >= validatedData.minSpread)
  
  // Filter by minimum confidence
  opportunities = opportunities.filter(opp => opp.confidence >= validatedData.minConfidence)

  return NextResponse.json({
    success: true,
    data: {
      arbitrageOpportunities: opportunities,
      totalOpportunities: opportunities.length,
      filters: {
        symbol: validatedData.symbol,
        minSpread: validatedData.minSpread,
        minConfidence: validatedData.minConfidence
      },
      timestamp: new Date().toISOString()
    }
  })
}

async function handleGetExchangeStatus(data: unknown) {
  const exchangeStatus = aggregator.getExchangeStatus()

  return NextResponse.json({
    success: true,
    data: {
      exchangeStatus,
      totalExchanges: exchangeStatus.length,
      onlineExchanges: exchangeStatus.filter(ex => ex.status === 'online').length,
      timestamp: new Date().toISOString()
    }
  })
}

async function handleUpdateConfig(data: unknown) {
  const validatedData = ConfigUpdateSchema.parse(data)
  
  aggregator.updateConfig(validatedData)

  return NextResponse.json({
    success: true,
    data: {
      message: 'Configuration updated successfully',
      updatedConfig: validatedData,
      timestamp: new Date().toISOString()
    }
  })
}

async function handleManageSymbol(data: unknown) {
  const validatedData = SymbolManagementSchema.parse(data)
  
  switch (validatedData.action) {
    case 'add':
      aggregator.addSymbol(validatedData.symbol)
      break
    case 'remove':
      aggregator.removeSymbol(validatedData.symbol)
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

async function handleGetExchangeData(data: unknown) {
  const { symbol, exchange } = data as { symbol: string; exchange: string }
  
  if (!symbol || !exchange) {
    return NextResponse.json(
      { error: 'Symbol and exchange are required' },
      { status: 400 }
    )
  }

  const exchangeData = aggregator.getExchangeData(symbol, exchange)
  
  if (!exchangeData) {
    return NextResponse.json(
      { error: 'Exchange data not found' },
      { status: 404 }
    )
  }

  return NextResponse.json({
    success: true,
    data: {
      exchangeData,
      symbol,
      exchange,
      timestamp: new Date().toISOString()
    }
  })
}

export async function GET() {
  // Initialize aggregator if not exists
  if (!aggregator) {
    aggregator = createMarketDataAggregator(defaultConfig)
  }

  return NextResponse.json({
    success: true,
    message: 'Real-time Market Data Aggregation API',
    version: '1.0.0',
    endpoints: {
      'POST /api/market-data': {
        actions: [
          'get_market_data',
          'get_all_market_data',
          'get_arbitrage_opportunities',
          'get_exchange_status',
          'update_config',
          'manage_symbol',
          'get_exchange_data'
        ]
      }
    },
    features: [
      'Multi-exchange data aggregation',
      'Real-time price normalization',
      'Order book aggregation',
      'Arbitrage opportunity detection',
      'Market metrics calculation',
      'Exchange status monitoring',
      'Configurable aggregation parameters',
      'WebSocket support for real-time updates'
    ],
    supportedExchanges: [
      'Binance',
      'Coinbase',
      'Kraken',
      'Bybit',
      'FTX'
    ],
    supportedSymbols: defaultConfig.symbols,
    configuration: defaultConfig,
    documentation: 'See API documentation for detailed request/response formats'
  })
}