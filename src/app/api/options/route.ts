import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { OptionPricingEngine, BlackScholesModel } from '@/lib/options/pricing-models'
import { createOptionsRiskManager } from '@/lib/options/risk-management'
import { createOptionsStrategyAnalyzer } from '@/lib/options/strategy-analyzer'
import { db } from '@/lib/db'

// Input validation schemas
const OptionPricingSchema = z.object({
  underlyingPrice: z.number().positive(),
  strikePrice: z.number().positive(),
  timeToExpiration: z.number().positive(),
  riskFreeRate: z.number().min(0),
  volatility: z.number().positive(),
  optionType: z.enum(['CALL', 'PUT']),
  dividendYield: z.number().min(0).optional(),
  model: z.enum(['black-scholes', 'binomial', 'monte-carlo']).optional(),
  modelParams: z.object({
    steps: z.number().positive().optional(),
    simulations: z.number().positive().optional(),
    timeSteps: z.number().positive().optional()
  }).optional()
})

const ImpliedVolatilitySchema = z.object({
  marketPrice: z.number().positive(),
  underlyingPrice: z.number().positive(),
  strikePrice: z.number().positive(),
  timeToExpiration: z.number().positive(),
  riskFreeRate: z.number().min(0),
  optionType: z.enum(['CALL', 'PUT']),
  dividendYield: z.number().min(0).optional(),
  maxIterations: z.number().positive().optional(),
  tolerance: z.number().positive().optional()
})

const RiskAnalysisSchema = z.object({
  portfolio: z.object({
    positions: z.array(z.object({
      id: z.string(),
      symbol: z.string(),
      optionType: z.enum(['CALL', 'PUT']),
      strikePrice: z.number().positive(),
      expirationDate: z.string(),
      side: z.enum(['LONG', 'SHORT']),
      size: z.number().positive(),
      entryPrice: z.number().positive(),
      currentPrice: z.number().positive(),
      underlyingPrice: z.number().positive(),
      impliedVolatility: z.number().positive()
    })),
    totalValue: z.number().min(0),
    cashBalance: z.number().min(0),
    marginUsed: z.number().min(0),
    marginAvailable: z.number().min(0)
  }),
  riskLimits: z.object({
    maxPortfolioDelta: z.number().optional(),
    maxPortfolioGamma: z.number().optional(),
    maxPortfolioTheta: z.number().optional(),
    maxPortfolioVega: z.number().optional(),
    maxPositionSize: z.number().positive().optional(),
    maxNotionalValue: z.number().positive().optional(),
    maxMarginUsage: z.number().min(0).max(1).optional(),
    maxConcentration: z.number().min(0).max(1).optional(),
    maxIVExposure: z.number().min(0).max(1).optional(),
    varLimit: z.number().positive().optional()
  }).optional()
})

const StrategyAnalysisSchema = z.object({
  strategy: z.object({
    name: z.string(),
    description: z.string(),
    type: z.enum(['directional', 'volatility', 'income', 'hedging', 'arbitrage']),
    legs: z.array(z.object({
      id: z.string(),
      symbol: z.string(),
      optionType: z.enum(['CALL', 'PUT']),
      strikePrice: z.number().positive(),
      expirationDate: z.string(),
      side: z.enum(['LONG', 'SHORT']),
      size: z.number().positive(),
      entryPrice: z.number().positive(),
      weight: z.number().min(0).max(1)
    })),
    maxProfit: z.number(),
    maxLoss: z.number(),
    breakEvenPoints: z.array(z.number()),
    probabilityOfProfit: z.number().min(0).max(1),
    riskRewardRatio: z.number(),
    requiredMargin: z.number()
  }),
  underlyingPrice: z.number().positive(),
  riskFreeRate: z.number().min(0).optional(),
  dividendYield: z.number().min(0).optional()
})

const PayoffDiagramSchema = z.object({
  legs: z.array(z.object({
    id: z.string(),
    symbol: z.string(),
    optionType: z.enum(['CALL', 'PUT']),
    strikePrice: z.number().positive(),
    expirationDate: z.string(),
    side: z.enum(['LONG', 'SHORT']),
    size: z.number().positive(),
    entryPrice: z.number().positive(),
    weight: z.number().min(0).max(1)
  })),
  priceRange: z.object({
    min: z.number().positive(),
    max: z.number().positive(),
    steps: z.number().positive().min(10)
  }),
  underlyingPrice: z.number().positive(),
  riskFreeRate: z.number().min(0).optional(),
  dividendYield: z.number().min(0).optional()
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

    switch (action) {
      case 'price_option':
        return await handleOptionPricing(data)
      
      case 'calculate_implied_volatility':
        return await handleImpliedVolatility(data)
      
      case 'analyze_risk':
        return await handleRiskAnalysis(data)
      
      case 'analyze_strategy':
        return await handleStrategyAnalysis(data)
      
      case 'calculate_payoff':
        return await handlePayoffDiagram(data)
      
      case 'get_portfolio_greeks':
        return await handlePortfolioGreeks(data)
      
      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        )
    }
  } catch (error) {
    console.error('Options API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

async function handleOptionPricing(data: unknown) {
  const validatedData = OptionPricingSchema.parse(data)
  
  const result = OptionPricingEngine.calculate(
    validatedData,
    validatedData.model || 'black-scholes',
    validatedData.modelParams
  )
  
  return NextResponse.json({
    success: true,
    data: {
      premium: result.premium,
      greeks: result.greeks,
      model: validatedData.model || 'black-scholes',
      inputs: validatedData
    }
  })
}

async function handleImpliedVolatility(data: unknown) {
  const validatedData = ImpliedVolatilitySchema.parse(data)
  
  const impliedVol = BlackScholesModel.calculateImpliedVolatility(
    validatedData.marketPrice,
    validatedData.underlyingPrice,
    validatedData.strikePrice,
    validatedData.timeToExpiration,
    validatedData.riskFreeRate,
    validatedData.optionType,
    validatedData.dividendYield,
    validatedData.maxIterations,
    validatedData.tolerance
  )
  
  return NextResponse.json({
    success: true,
    data: {
      impliedVolatility: impliedVol,
      marketPrice: validatedData.marketPrice,
      convergence: {
        iterations: validatedData.maxIterations || 100,
        tolerance: validatedData.tolerance || 1e-6
      }
    }
  })
}

async function handleRiskAnalysis(data: unknown) {
  const validatedData = RiskAnalysisSchema.parse(data)
  
  const riskManager = createOptionsRiskManager(
    validatedData.portfolio,
    validatedData.riskLimits
  )
  
  const riskMetrics = riskManager.calculateRiskMetrics()
  const alerts = riskManager.checkRiskLimits()
  const hedgeRecommendations = riskManager.generateHedgeRecommendations()
  
  return NextResponse.json({
    success: true,
    data: {
      riskMetrics,
      alerts,
      hedgeRecommendations,
      riskLimits: riskManager.getRiskLimits(),
      portfolioSummary: {
        totalPositions: validatedData.portfolio.positions.length,
        totalValue: validatedData.portfolio.totalValue,
        marginUsage: validatedData.portfolio.marginUsed / (validatedData.portfolio.marginUsed + validatedData.portfolio.marginAvailable)
      }
    }
  })
}

async function handleStrategyAnalysis(data: unknown) {
  const validatedData = StrategyAnalysisSchema.parse(data)
  
  const analyzer = createOptionsStrategyAnalyzer()
  
  const analyzedStrategy = analyzer.analyzeStrategy(
    validatedData.strategy,
    validatedData.underlyingPrice,
    validatedData.riskFreeRate || 0.02,
    validatedData.dividendYield || 0
  )
  
  return NextResponse.json({
    success: true,
    data: {
      strategy: analyzedStrategy,
      analysis: {
        breakEvenAnalysis: analyzedStrategy.breakEvenAnalysis,
        greeks: analyzedStrategy.greeks,
        timeDecayAnalysis: analyzedStrategy.timeDecayAnalysis,
        volatilityAnalysis: analyzedStrategy.volatilityAnalysis,
        marketConditions: analyzedStrategy.marketConditions
      }
    }
  })
}

async function handlePayoffDiagram(data: unknown) {
  const validatedData = PayoffDiagramSchema.parse(data)
  
  const analyzer = createOptionsStrategyAnalyzer()
  
  const payoffData = analyzer.calculatePayoffDiagram(
    validatedData.legs,
    validatedData.priceRange,
    validatedData.underlyingPrice,
    validatedData.riskFreeRate || 0.02,
    validatedData.dividendYield || 0
  )
  
  return NextResponse.json({
    success: true,
    data: {
      payoffDiagram: payoffData,
      priceRange: validatedData.priceRange,
      underlyingPrice: validatedData.underlyingPrice,
      summary: {
        maxProfit: Math.max(...payoffData.map(p => p.payoff)),
        maxLoss: Math.min(...payoffData.map(p => p.payoff)),
        breakEvenPoints: payoffData
          .filter((p, i, arr) => i > 0 && 
            ((arr[i-1].payoff < 0 && p.payoff >= 0) || (arr[i-1].payoff > 0 && p.payoff <= 0)))
          .map(p => p.price)
      }
    }
  })
}

async function handlePortfolioGreeks(data: unknown) {
  const positionsSchema = z.object({
    positions: z.array(z.object({
      id: z.string(),
      symbol: z.string(),
      optionType: z.enum(['CALL', 'PUT']),
      strikePrice: z.number().positive(),
      expirationDate: z.string(),
      side: z.enum(['LONG', 'SHORT']),
      size: z.number().positive(),
      underlyingPrice: z.number().positive(),
      impliedVolatility: z.number().positive()
    }))
  })
  
  const validatedData = positionsSchema.parse(data)
  
  const portfolioGreeks = OptionPricingEngine.calculatePortfolioGreeks(
    validatedData.positions.map(position => ({
      quantity: position.side === 'LONG' ? position.size : -position.size,
      optionType: position.optionType,
      pricingInput: {
        underlyingPrice: position.underlyingPrice,
        strikePrice: position.strikePrice,
        timeToExpiration: Math.max(0.001, (new Date(position.expirationDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24 * 365)),
        riskFreeRate: 0.02,
        volatility: position.impliedVolatility,
        optionType: position.optionType
      }
    }))
  )
  
  return NextResponse.json({
    success: true,
    data: {
      portfolioGreeks,
      positionCount: validatedData.positions.length,
      calculationTimestamp: new Date().toISOString()
    }
  })
}

export async function GET() {
  return NextResponse.json({
    success: true,
    message: 'Options Trading API',
    endpoints: {
      'POST /api/options': {
        actions: [
          'price_option',
          'calculate_implied_volatility',
          'analyze_risk',
          'analyze_strategy',
          'calculate_payoff',
          'get_portfolio_greeks'
        ]
      }
    },
    documentation: 'See API documentation for detailed request/response formats'
  })
}