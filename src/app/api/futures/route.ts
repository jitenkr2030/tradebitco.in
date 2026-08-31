import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createFuturesMarginTradingEngine } from '@/lib/futures/margin-trading'
import { db } from '@/lib/db'

// Input validation schemas
const FuturesOrderSchema = z.object({
  symbol: z.string().min(1, 'Symbol is required'),
  side: z.enum(['BUY', 'SELL']),
  type: z.enum(['MARKET', 'LIMIT', 'STOP', 'STOP_LIMIT', 'TAKE_PROFIT', 'TAKE_PROFIT_LIMIT', 'TRAILING_STOP']),
  amount: z.number().positive('Amount must be positive'),
  price: z.number().positive('Price must be positive').optional(),
  stopPrice: z.number().positive('Stop price must be positive').optional(),
  leverage: z.number().positive('Leverage must be positive'),
  marginMode: z.enum(['ISOLATED', 'CROSS']),
  positionMode: z.enum(['HEDGE', 'ONE_WAY']),
  reduceOnly: z.boolean().default(false),
  timeInForce: z.enum(['GTC', 'IOC', 'FOK']).optional(),
  takeProfit: z.number().positive('Take profit must be positive').optional(),
  stopLoss: z.number().positive('Stop loss must be positive').optional(),
  postOnly: z.boolean().default(false),
  hidden: z.boolean().default(false),
  icebergQty: z.number().positive('Iceberg quantity must be positive').optional()
})

const MarginAccountSchema = z.object({
  userId: z.string(),
  accountId: z.string()
})

const PositionSchema = z.object({
  userId: z.string(),
  accountId: z.string(),
  symbol: z.string().optional()
})

const FundingRateSchema = z.object({
  symbol: z.string().min(1, 'Symbol is required')
})

const LiquidationCheckSchema = z.object({
  userId: z.string(),
  accountId: z.string()
})

const MarginCallSchema = z.object({
  userId: z.string(),
  accountId: z.string()
})

const LeverageConfigSchema = z.object({
  symbol: z.string().min(1, 'Symbol is required')
})

const FundingProcessSchema = z.object({
  symbols: z.array(z.string()).optional()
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

    // Get user ID from session (in real implementation)
    const userId = 'demo_user' // This would come from authentication

    switch (action) {
      case 'place_order':
        return await handlePlaceOrder(userId, data)
      
      case 'get_margin_account':
        return await handleGetMarginAccount(userId, data)
      
      case 'get_positions':
        return await handleGetPositions(userId, data)
      
      case 'get_funding_rate':
        return await handleGetFundingRate(data)
      
      case 'check_liquidations':
        return await handleCheckLiquidations(userId, data)
      
      case 'get_margin_calls':
        return await handleGetMarginCalls(userId, data)
      
      case 'get_leverage_config':
        return await handleGetLeverageConfig(data)
      
      case 'process_funding':
        return await handleProcessFunding(data)
      
      case 'calculate_liquidation_price':
        return await handleCalculateLiquidationPrice(data)
      
      case 'calculate_margin':
        return await handleCalculateMargin(data)
      
      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        )
    }
  } catch (error) {
    console.error('Futures API error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    )
  }
}

async function handlePlaceOrder(userId: string, data: unknown) {
  const validatedData = FuturesOrderSchema.parse(data)
  
  const engine = createFuturesMarginTradingEngine()
  
  const result = await engine.placeOrder(
    userId,
    validatedData.symbol, // Using symbol as accountId for demo
    validatedData
  )
  
  return NextResponse.json({
    success: true,
    data: {
      order: result,
      timestamp: new Date().toISOString()
    }
  })
}

async function handleGetMarginAccount(userId: string, data: unknown) {
  const validatedData = MarginAccountSchema.parse(data)
  
  const engine = createFuturesMarginTradingEngine()
  const marginAccount = engine.getMarginAccount(userId, validatedData.accountId)
  
  if (!marginAccount) {
    return NextResponse.json(
      { error: 'Margin account not found' },
      { status: 404 }
    )
  }
  
  return NextResponse.json({
    success: true,
    data: {
      marginAccount,
      timestamp: new Date().toISOString()
    }
  })
}

async function handleGetPositions(userId: string, data: unknown) {
  const validatedData = PositionSchema.parse(data)
  
  const engine = createFuturesMarginTradingEngine()
  const positions = engine.getPositions(userId, validatedData.accountId)
  
  // Filter by symbol if provided
  const filteredPositions = validatedData.symbol ?
    positions.filter(p => p.symbol === validatedData.symbol) :
    positions
  
  return NextResponse.json({
    success: true,
    data: {
      positions: filteredPositions,
      totalPositions: filteredPositions.length,
      timestamp: new Date().toISOString()
    }
  })
}

async function handleGetFundingRate(data: unknown) {
  const validatedData = FundingRateSchema.parse(data)
  
  const engine = createFuturesMarginTradingEngine()
  const fundingRate = engine.getFundingRate(validatedData.symbol)
  
  if (!fundingRate) {
    return NextResponse.json(
      { error: 'Funding rate not found for symbol' },
      { status: 404 }
    )
  }
  
  return NextResponse.json({
    success: true,
    data: {
      fundingRate,
      timestamp: new Date().toISOString()
    }
  })
}

async function handleCheckLiquidations(userId: string, data: unknown) {
  const validatedData = LiquidationCheckSchema.parse(data)
  
  const engine = createFuturesMarginTradingEngine()
  const liquidations = await engine.checkLiquidations()
  
  return NextResponse.json({
    success: true,
    data: {
      liquidations,
      liquidationCount: liquidations.length,
      timestamp: new Date().toISOString()
    }
  })
}

async function handleGetMarginCalls(userId: string, data: unknown) {
  const validatedData = MarginCallSchema.parse(data)
  
  const engine = createFuturesMarginTradingEngine()
  const marginCalls = engine.getMarginCalls(userId, validatedData.accountId)
  
  return NextResponse.json({
    success: true,
    data: {
      marginCalls,
      activeMarginCalls: marginCalls.filter(mc => mc.status === 'ACTIVE'),
      timestamp: new Date().toISOString()
    }
  })
}

async function handleGetLeverageConfig(data: unknown) {
  const validatedData = LeverageConfigSchema.parse(data)
  
  const engine = createFuturesMarginTradingEngine()
  const leverageConfig = engine['leverageConfigs'].get(validatedData.symbol)
  
  if (!leverageConfig) {
    return NextResponse.json(
      { error: 'Leverage configuration not found for symbol' },
      { status: 404 }
    )
  }
  
  return NextResponse.json({
    success: true,
    data: {
      leverageConfig,
      timestamp: new Date().toISOString()
    }
  })
}

async function handleProcessFunding(data: unknown) {
  const validatedData = FundingProcessSchema.parse(data)
  
  const engine = createFuturesMarginTradingEngine()
  await engine.processFundingRates()
  
  return NextResponse.json({
    success: true,
    data: {
      message: 'Funding rates processed successfully',
      processedSymbols: validatedData.symbols || 'all',
      timestamp: new Date().toISOString()
    }
  })
}

async function handleCalculateLiquidationPrice(data: unknown) {
  const orderData = FuturesOrderSchema.omit({ 
    takeProfit: true, 
    stopLoss: true, 
    postOnly: true, 
    hidden: true, 
    icebergQty: true 
  }).parse(data)
  
  const engine = createFuturesMarginTradingEngine()
  
  // Create a mock margin account for calculation
  const mockMarginAccount = {
    totalMaintenanceMargin: 0,
    totalMarginBalance: 10000
  } as any
  
  const liquidationPrice = engine.calculateLiquidationPrice(
    orderData,
    43250, // Mock mark price
    mockMarginAccount
  )
  
  return NextResponse.json({
    success: true,
    data: {
      liquidationPrice,
      orderDetails: orderData,
      timestamp: new Date().toISOString()
    }
  })
}

async function handleCalculateMargin(data: unknown) {
  const orderData = FuturesOrderSchema.omit({ 
    takeProfit: true, 
    stopLoss: true, 
    postOnly: true, 
    hidden: true, 
    icebergQty: true 
  }).parse(data)
  
  const engine = createFuturesMarginTradingEngine()
  const requiredMargin = engine.calculateRequiredMargin(orderData)
  
  return NextResponse.json({
    success: true,
    data: {
      requiredMargin,
      orderDetails: orderData,
      timestamp: new Date().toISOString()
    }
  })
}

export async function GET() {
  return NextResponse.json({
    success: true,
    message: 'Futures and Margin Trading API',
    endpoints: {
      'POST /api/futures': {
        actions: [
          'place_order',
          'get_margin_account',
          'get_positions',
          'get_funding_rate',
          'check_liquidations',
          'get_margin_calls',
          'get_leverage_config',
          'process_funding',
          'calculate_liquidation_price',
          'calculate_margin'
        ]
      }
    },
    features: [
      'Leveraged trading up to 125x',
      'Isolated and cross margin modes',
      'Real-time liquidation protection',
      'Funding rate calculations',
      'Margin call monitoring',
      'Tiered leverage system',
      'Position management',
      'Risk assessment'
    ],
    documentation: 'See API documentation for detailed request/response formats'
  })
}