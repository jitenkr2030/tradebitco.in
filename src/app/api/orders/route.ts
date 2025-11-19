import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createAdvancedOrderEngine } from '@/lib/orders/advanced-orders'
import { OrderSide, OrderType, OrderStatus } from '@prisma/client'

// Input validation schemas
const AdvancedOrderSchema = z.object({
  symbol: z.string().min(1, 'Symbol is required'),
  side: z.enum(['BUY', 'SELL']),
  type: z.enum(['MARKET', 'LIMIT', 'STOP', 'STOP_LIMIT', 'TAKE_PROFIT', 'TAKE_PROFIT_LIMIT', 'TRAILING_STOP']),
  amount: z.number().positive('Amount must be positive'),
  price: z.number().positive('Price must be positive').optional(),
  stopPrice: z.number().positive('Stop price must be positive').optional(),
  conditions: z.array(z.object({
    type: z.enum(['price', 'time', 'volume', 'technical', 'portfolio', 'market']),
    operator: z.enum(['greater_than', 'less_than', 'equals', 'crosses', 'crosses_above', 'crosses_below']),
    value: z.number(),
    symbol: z.string().optional(),
    timeframe: z.string().optional(),
    parameter: z.string().optional(),
    isActive: z.boolean().default(true)
  })).min(1, 'At least one condition is required'),
  executionStrategy: z.object({
    type: z.enum(['immediate', 'twap', 'vwap', 'iceberg', 'stop_loss', 'take_profit', 'trailing_stop', 'oco', 'oto']),
    parameters: z.record(z.string(), z.any()).optional(),
    priority: z.enum(['low', 'medium', 'high']).default('medium')
  }),
  riskManagement: z.object({
    maxSlippage: z.number().min(0).max(1).default(0.01),
    maxDailyLoss: z.number().positive().optional(),
    maxPositionSize: z.number().positive().optional(),
    stopLoss: z.object({
      type: z.enum(['fixed', 'percentage', 'trailing']),
      value: z.number().positive()
    }).optional(),
    takeProfit: z.object({
      type: z.enum(['fixed', 'percentage', 'multiple']),
      value: z.number().positive()
    }).optional(),
    timeInForce: z.enum(['GTC', 'IOC', 'FOK', 'DAY']).default('GTC'),
    postOnly: z.boolean().default(false),
    reduceOnly: z.boolean().default(false)
  }),
  expiresAt: z.string().datetime().optional(),
  metadata: z.record(z.string(), z.any()).optional()
})

const AlgorithmicOrderSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().min(1, 'Description is required'),
  type: z.enum(['market_making', 'arbitrage', 'statistical_arbitrage', 'momentum', 'mean_reversion', 'pairs_trading']),
  parameters: z.record(z.string(), z.any()),
  symbol: z.string().min(1, 'Symbol is required'),
  initialAmount: z.number().positive('Initial amount must be positive')
})

const OrderActionSchema = z.object({
  orderId: z.string(),
  action: z.enum(['cancel', 'modify', 'pause', 'resume'])
})

const OrderQuerySchema = z.object({
  userId: z.string(),
  status: z.enum(['OPEN', 'FILLED', 'CANCELED', 'REJECTED', 'PARTIALLY_FILLED']).optional(),
  symbol: z.string().optional(),
  type: z.enum(['immediate', 'twap', 'vwap', 'iceberg', 'stop_loss', 'take_profit', 'trailing_stop', 'oco', 'oto']).optional()
})

const MarketDataSchema = z.object({
  symbol: z.string().min(1, 'Symbol is required')
})

const ExecutionHistorySchema = z.object({
  orderId: z.string().optional(),
  limit: z.number().positive().optional().default(100)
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
      case 'create_advanced_order':
        return await handleCreateAdvancedOrder(userId, data)
      
      case 'create_algorithmic_order':
        return await handleCreateAlgorithmicOrder(userId, data)
      
      case 'execute_algorithmic_order':
        return await handleExecuteAlgorithmicOrder(userId, data)
      
      case 'cancel_order':
        return await handleCancelOrder(userId, data)
      
      case 'modify_order':
        return await handleModifyOrder(userId, data)
      
      case 'pause_algorithmic_order':
        return await handlePauseAlgorithmicOrder(userId, data)
      
      case 'resume_algorithmic_order':
        return await handleResumeAlgorithmicOrder(userId, data)
      
      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        )
    }
  } catch (error) {
    console.error('Advanced Orders API error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    )
  }
}

async function handleCreateAdvancedOrder(userId: string, data: unknown) {
  const validatedData = AdvancedOrderSchema.parse(data)
  
  const engine = createAdvancedOrderEngine()
  
  const order = await engine.createAdvancedOrder(
    userId,
    validatedData.symbol, // Using symbol as accountId for demo
    {
      ...validatedData,
      userId,
      exchangeAccountId: validatedData.symbol,
      metadata: validatedData.metadata || {},
      conditions: validatedData.conditions.map((condition, index) => ({
        ...condition,
        id: `condition_${index}_${Date.now()}`,
        createdAt: new Date()
      })),
      expiresAt: validatedData.expiresAt ? new Date(validatedData.expiresAt) : undefined,
      executionStrategy: {
        ...validatedData.executionStrategy,
        parameters: validatedData.executionStrategy.parameters || {}
      }
    }
  )
  
  return NextResponse.json({
    success: true,
    data: {
      order,
      message: 'Advanced order created successfully',
      timestamp: new Date().toISOString()
    }
  })
}

async function handleCreateAlgorithmicOrder(userId: string, data: unknown) {
  const validatedData = AlgorithmicOrderSchema.parse(data)
  
  const engine = createAdvancedOrderEngine()
  
  // Create algorithmic order structure
  const algorithmicOrder = {
    id: `algo_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    userId,
    ...validatedData,
    status: 'paused' as const,
    performance: {
      totalTrades: 0,
      winRate: 0,
      profitFactor: 0,
      sharpeRatio: 0,
      maxDrawdown: 0
    },
    createdAt: new Date(),
    orders: []
  }
  
  // Store in engine (in real implementation, this would be in database)
  engine['algorithmicOrders'].set(algorithmicOrder.id, algorithmicOrder)
  
  return NextResponse.json({
    success: true,
    data: {
      algorithmicOrder,
      message: 'Algorithmic order created successfully',
      timestamp: new Date().toISOString()
    }
  })
}

async function handleExecuteAlgorithmicOrder(userId: string, data: unknown) {
  const { algorithmId } = data as { algorithmId: string }
  
  if (!algorithmId) {
    return NextResponse.json(
      { error: 'Algorithm ID is required' },
      { status: 400 }
    )
  }
  
  const engine = createAdvancedOrderEngine()
  const algorithmicOrder = engine.getAlgorithmicOrder(algorithmId)
  
  if (!algorithmicOrder) {
    return NextResponse.json(
      { error: 'Algorithmic order not found' },
      { status: 404 }
    )
  }
  
  if (algorithmicOrder.userId !== userId) {
    return NextResponse.json(
      { error: 'Unauthorized access to algorithmic order' },
      { status: 403 }
    )
  }
  
  await engine.executeAlgorithmicOrder(algorithmicOrder)
  
  return NextResponse.json({
    success: true,
    data: {
      algorithmicOrder,
      message: 'Algorithmic order execution started',
      timestamp: new Date().toISOString()
    }
  })
}

async function handleCancelOrder(userId: string, data: unknown) {
  const { orderId } = data as { orderId: string }
  
  if (!orderId) {
    return NextResponse.json(
      { error: 'Order ID is required' },
      { status: 400 }
    )
  }
  
  const engine = createAdvancedOrderEngine()
  const order = engine.getOrder(orderId)
  
  if (!order) {
    return NextResponse.json(
      { error: 'Order not found' },
      { status: 404 }
    )
  }
  
  if (order.userId !== userId) {
    return NextResponse.json(
      { error: 'Unauthorized access to order' },
      { status: 403 }
    )
  }
  
  await engine.cancelOrder(orderId)
  
  return NextResponse.json({
    success: true,
    data: {
      orderId,
      status: 'canceled',
      message: 'Order canceled successfully',
      timestamp: new Date().toISOString()
    }
  })
}

async function handleModifyOrder(userId: string, data: unknown) {
  const { orderId, modifications } = data as { orderId: string; modifications: any }
  
  if (!orderId || !modifications) {
    return NextResponse.json(
      { error: 'Order ID and modifications are required' },
      { status: 400 }
    )
  }
  
  const engine = createAdvancedOrderEngine()
  const order = engine.getOrder(orderId)
  
  if (!order) {
    return NextResponse.json(
      { error: 'Order not found' },
      { status: 404 }
    )
  }
  
  if (order.userId !== userId) {
    return NextResponse.json(
      { error: 'Unauthorized access to order' },
      { status: 403 }
    )
  }
  
  // In a real implementation, this would modify the order
  // For now, we'll just return success
  return NextResponse.json({
    success: true,
    data: {
      orderId,
      modifications,
      message: 'Order modified successfully',
      timestamp: new Date().toISOString()
    }
  })
}

async function handlePauseAlgorithmicOrder(userId: string, data: unknown) {
  const { algorithmId } = data as { algorithmId: string }
  
  if (!algorithmId) {
    return NextResponse.json(
      { error: 'Algorithm ID is required' },
      { status: 400 }
    )
  }
  
  const engine = createAdvancedOrderEngine()
  const algorithmicOrder = engine.getAlgorithmicOrder(algorithmId)
  
  if (!algorithmicOrder) {
    return NextResponse.json(
      { error: 'Algorithmic order not found' },
      { status: 404 }
    )
  }
  
  if (algorithmicOrder.userId !== userId) {
    return NextResponse.json(
      { error: 'Unauthorized access to algorithmic order' },
      { status: 403 }
    )
  }
  
  algorithmicOrder.status = 'paused'
  engine['algorithmicOrders'].set(algorithmicOrder.id, algorithmicOrder)
  
  return NextResponse.json({
    success: true,
    data: {
      algorithmId,
      status: 'paused',
      message: 'Algorithmic order paused successfully',
      timestamp: new Date().toISOString()
    }
  })
}

async function handleResumeAlgorithmicOrder(userId: string, data: unknown) {
  const { algorithmId } = data as { algorithmId: string }
  
  if (!algorithmId) {
    return NextResponse.json(
      { error: 'Algorithm ID is required' },
      { status: 400 }
    )
  }
  
  const engine = createAdvancedOrderEngine()
  const algorithmicOrder = engine.getAlgorithmicOrder(algorithmId)
  
  if (!algorithmicOrder) {
    return NextResponse.json(
      { error: 'Algorithmic order not found' },
      { status: 404 }
    )
  }
  
  if (algorithmicOrder.userId !== userId) {
    return NextResponse.json(
      { error: 'Unauthorized access to algorithmic order' },
      { status: 403 }
    )
  }
  
  await engine.executeAlgorithmicOrder(algorithmicOrder)
  
  return NextResponse.json({
    success: true,
    data: {
      algorithmId,
      status: 'resumed',
      message: 'Algorithmic order resumed successfully',
      timestamp: new Date().toISOString()
    }
  })
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const action = searchParams.get('action')
  const userId = searchParams.get('userId') || 'demo_user'

  if (!action) {
    return NextResponse.json({
      success: true,
      message: 'Advanced Orders API',
      endpoints: {
        'POST /api/orders': {
          actions: [
            'create_advanced_order',
            'create_algorithmic_order',
            'execute_algorithmic_order',
            'cancel_order',
            'modify_order',
            'pause_algorithmic_order',
            'resume_algorithmic_order'
          ]
        },
        'GET /api/orders': {
          actions: [
            'get_orders',
            'get_algorithmic_orders',
            'get_order_routing',
            'get_execution_history',
            'get_market_data'
          ],
          parameters: {
            action: 'required',
            userId: 'optional',
            orderId: 'optional',
            symbol: 'optional',
            status: 'optional',
            type: 'optional',
            limit: 'optional'
          }
        }
      },
      features: [
        'Conditional orders with multiple triggers',
        'Algorithmic trading strategies',
        'Smart order routing across exchanges',
        'TWAP, VWAP, Iceberg execution strategies',
        'Trailing stop and OCO orders',
        'Real-time order monitoring',
        'Advanced risk management',
        'Execution history and analytics'
      ],
      documentation: 'See API documentation for detailed request/response formats'
    })
  }

  const engine = createAdvancedOrderEngine()

  try {
    switch (action) {
      case 'get_orders':
        return await handleGetOrders(engine, userId, searchParams)
      
      case 'get_algorithmic_orders':
        return await handleGetAlgorithmicOrders(engine, userId, searchParams)
      
      case 'get_order_routing':
        return await handleGetOrderRouting(engine, searchParams)
      
      case 'get_execution_history':
        return await handleGetExecutionHistory(engine, searchParams)
      
      case 'get_market_data':
        return await handleGetMarketData(engine, searchParams)
      
      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        )
    }
  } catch (error) {
    console.error('Advanced Orders GET API error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    )
  }
}

async function handleGetOrders(engine: any, userId: string, searchParams: URLSearchParams) {
  const status = searchParams.get('status') as OrderStatus | undefined
  const symbol = searchParams.get('symbol') || undefined
  const type = searchParams.get('type') || undefined

  let orders = engine.getOrders(userId)

  if (status) {
    orders = orders.filter(order => order.status === status)
  }

  if (symbol) {
    orders = orders.filter(order => order.symbol === symbol)
  }

  if (type) {
    orders = orders.filter(order => order.executionStrategy.type === type)
  }

  return NextResponse.json({
    success: true,
    data: {
      orders,
      totalOrders: orders.length,
      filters: { status, symbol, type },
      timestamp: new Date().toISOString()
    }
  })
}

async function handleGetAlgorithmicOrders(engine: any, userId: string, searchParams: URLSearchParams) {
  const algorithmicOrders = engine.getAlgorithmicOrders(userId)

  return NextResponse.json({
    success: true,
    data: {
      algorithmicOrders,
      totalAlgorithmicOrders: algorithmicOrders.length,
      timestamp: new Date().toISOString()
    }
  })
}

async function handleGetOrderRouting(engine: any, searchParams: URLSearchParams) {
  const orderId = searchParams.get('orderId')

  if (!orderId) {
    return NextResponse.json(
      { error: 'Order ID is required' },
      { status: 400 }
    )
  }

  const routing = engine.getOrderRouting(orderId)

  if (!routing) {
    return NextResponse.json(
      { error: 'Order routing not found' },
      { status: 404 }
    )
  }

  return NextResponse.json({
    success: true,
    data: {
      routing,
      timestamp: new Date().toISOString()
    }
  })
}

async function handleGetExecutionHistory(engine: any, searchParams: URLSearchParams) {
  const orderId = searchParams.get('orderId') || undefined
  const limit = parseInt(searchParams.get('limit') || '100')

  const history = engine.getExecutionHistory(orderId)

  return NextResponse.json({
    success: true,
    data: {
      executionHistory: history.slice(-limit),
      totalEntries: history.length,
      displayedEntries: Math.min(limit, history.length),
      timestamp: new Date().toISOString()
    }
  })
}

async function handleGetMarketData(engine: any, searchParams: URLSearchParams) {
  const symbol = searchParams.get('symbol')

  if (!symbol) {
    return NextResponse.json(
      { error: 'Symbol is required' },
      { status: 400 }
    )
  }

  const marketData = engine.getMarketDataForSymbol(symbol)

  if (!marketData) {
    return NextResponse.json(
      { error: 'Market data not found for symbol' },
      { status: 404 }
    )
  }

  return NextResponse.json({
    success: true,
    data: {
      symbol,
      marketData,
      timestamp: new Date().toISOString()
    }
  })
}