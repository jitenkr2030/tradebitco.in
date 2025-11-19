/**
 * Options Strategy Analyzer
 * 
 * Comprehensive analysis and evaluation of options trading strategies
 * including payoff diagrams, risk-reward analysis, and strategy optimization
 */

import { OptionType, OrderSide } from '@prisma/client'
import { OptionPricingEngine, OptionPricingInput, OptionGreeks } from './pricing-models'
import { OptionsRiskManager, OptionsPosition, OptionsPortfolio } from './risk-management'

export interface StrategyLeg {
  id: string
  symbol: string
  optionType: OptionType
  strikePrice: number
  expirationDate: string
  side: 'LONG' | 'SHORT'
  size: number
  entryPrice: number
  weight: number // For multi-leg strategies
}

export interface OptionsStrategy {
  id: string
  name: string
  description: string
  type: 'directional' | 'volatility' | 'income' | 'hedging' | 'arbitrage'
  legs: StrategyLeg[]
  maxProfit: number
  maxLoss: number
  breakEvenPoints: number[]
  probabilityOfProfit: number
  riskRewardRatio: number
  requiredMargin: number
  breakEvenAnalysis: {
    upperBreakEven?: number
    lowerBreakEven?: number
    maxProfitRange?: [number, number]
    maxLossRange?: [number, number]
  }
  greeks: OptionGreeks
  timeDecayAnalysis: {
    dailyTheta: number
    weeklyTheta: number
    criticalTimePoints: string[]
  }
  volatilityAnalysis: {
    vegaExposure: number
    impliedVolatilityRange: [number, number]
    volatilitySkew: number
  }
  marketConditions: {
    bullish: boolean
    bearish: boolean
    neutral: boolean
    highVolatility: boolean
    lowVolatility: boolean
    trendFollowing: boolean
    meanReverting: boolean
  }
}

export interface StrategyPerformance {
  strategyId: string
  historicalReturns: number[]
  winRate: number
  averageWin: number
  averageLoss: number
  profitFactor: number
  sharpeRatio: number
  sortinoRatio: number
  maxDrawdown: number
  calmarRatio: number
  beta: number
  alpha: number
  informationRatio: number
}

export interface StrategyOptimization {
  strategyId: string
  optimizationTarget: 'max_profit' | 'min_risk' | 'max_sharpe' | 'max_win_rate' | 'min_drawdown'
  optimizedParameters: {
    strikeSelection: number[]
    expirationSelection: string[]
    positionSizing: number[]
    hedgeRatio: number
  }
  expectedImprovement: number
  confidenceLevel: number
  backtestResults: StrategyPerformance
}

export interface StrategyComparison {
  strategies: OptionsStrategy[]
  comparisonMetrics: {
    riskAdjustedReturn: number
    capitalEfficiency: number
    liquidityScore: number
    complexityScore: number
    executionDifficulty: number
  }
  ranking: {
    overall: string[]
    byRisk: string[]
    byReturn: string[]
    byComplexity: string[]
  }
  recommendation: {
    bestStrategy: string
    reasoning: string
    riskProfile: 'conservative' | 'moderate' | 'aggressive'
  }
}

export class OptionsStrategyAnalyzer {
  private pricingEngine: typeof OptionPricingEngine
  private riskManager: OptionsRiskManager

  constructor() {
    this.pricingEngine = OptionPricingEngine
  }

  /**
   * Analyze a complete options strategy
   */
  analyzeStrategy(
    strategy: Omit<OptionsStrategy, 'id' | 'breakEvenAnalysis' | 'greeks' | 'timeDecayAnalysis' | 'volatilityAnalysis' | 'marketConditions'>,
    underlyingPrice: number,
    riskFreeRate: number = 0.02,
    dividendYield: number = 0
  ): OptionsStrategy {
    const strategyId = this.generateStrategyId(strategy)
    
    // Calculate strategy Greeks
    const greeks = this.calculateStrategyGreeks(strategy.legs, underlyingPrice, riskFreeRate, dividendYield)
    
    // Calculate break-even analysis
    const breakEvenAnalysis = this.calculateBreakEvenAnalysis(strategy.legs, underlyingPrice)
    
    // Calculate time decay analysis
    const timeDecayAnalysis = this.calculateTimeDecayAnalysis(strategy.legs, underlyingPrice, riskFreeRate, dividendYield)
    
    // Calculate volatility analysis
    const volatilityAnalysis = this.calculateVolatilityAnalysis(strategy.legs, underlyingPrice, riskFreeRate, dividendYield)
    
    // Determine optimal market conditions
    const marketConditions = this.determineMarketConditions(strategy)
    
    return {
      id: strategyId,
      ...strategy,
      breakEvenAnalysis,
      greeks,
      timeDecayAnalysis,
      volatilityAnalysis,
      marketConditions
    }
  }

  /**
   * Calculate strategy payoff at different underlying prices
   */
  calculatePayoffDiagram(
    legs: StrategyLeg[],
    priceRange: { min: number; max: number; steps: number },
    underlyingPrice: number,
    riskFreeRate: number = 0.02,
    dividendYield: number = 0
  ): { price: number; payoff: number; probability: number }[] {
    const results: { price: number; payoff: number; probability: number }[] = []
    const stepSize = (priceRange.max - priceRange.min) / priceRange.steps
    
    for (let i = 0; i <= priceRange.steps; i++) {
      const price = priceRange.min + i * stepSize
      let totalPayoff = 0
      
      for (const leg of legs) {
        const timeToExpiration = this.calculateTimeToExpiration(leg.expirationDate)
        const pricingInput: OptionPricingInput = {
          underlyingPrice: price,
          strikePrice: leg.strikePrice,
          timeToExpiration,
          riskFreeRate,
          volatility: this.getImpliedVolatility(leg),
          optionType: leg.optionType,
          dividendYield
        }
        
        const optionPrice = this.pricingEngine.calculate(pricingInput).premium
        const legPayoff = leg.side === 'LONG' ? 
          (optionPrice - leg.entryPrice) * leg.size * 100 : 
          (leg.entryPrice - optionPrice) * leg.size * 100
        
        totalPayoff += legPayoff
      }
      
      // Calculate probability using log-normal distribution
      const probability = this.calculatePriceProbability(price, underlyingPrice, 0.2, timeToExpiration)
      
      results.push({ price, payoff: totalPayoff, probability })
    }
    
    return results
  }

  /**
   * Calculate strategy Greeks
   */
  private calculateStrategyGreeks(
    legs: StrategyLeg[],
    underlyingPrice: number,
    riskFreeRate: number,
    dividendYield: number
  ): OptionGreeks {
    let totalDelta = 0
    let totalGamma = 0
    let totalTheta = 0
    let totalVega = 0
    let totalRho = 0
    let totalIV = 0
    let totalWeight = 0

    for (const leg of legs) {
      const timeToExpiration = this.calculateTimeToExpiration(leg.expirationDate)
      const pricingInput: OptionPricingInput = {
        underlyingPrice,
        strikePrice: leg.strikePrice,
        timeToExpiration,
        riskFreeRate,
        volatility: this.getImpliedVolatility(leg),
        optionType: leg.optionType,
        dividendYield
      }

      const greeks = this.pricingEngine.calculate(pricingInput).greeks
      const weight = Math.abs(leg.size * leg.entryPrice)
      
      totalDelta += leg.side === 'LONG' ? greeks.delta * leg.size : -greeks.delta * leg.size
      totalGamma += leg.side === 'LONG' ? greeks.gamma * leg.size : -greeks.gamma * leg.size
      totalTheta += leg.side === 'LONG' ? greeks.theta * leg.size : -greeks.theta * leg.size
      totalVega += leg.side === 'LONG' ? greeks.vega * leg.size : -greeks.vega * leg.size
      totalRho += leg.side === 'LONG' ? greeks.rho * leg.size : -greeks.rho * leg.size
      totalIV += greeks.impliedVolatility * weight
      totalWeight += weight
    }

    return {
      delta: totalDelta,
      gamma: totalGamma,
      theta: totalTheta,
      vega: totalVega,
      rho: totalRho,
      impliedVolatility: totalWeight > 0 ? totalIV / totalWeight : 0
    }
  }

  /**
   * Calculate break-even analysis
   */
  private calculateBreakEvenAnalysis(legs: StrategyLeg[], underlyingPrice: number) {
    const priceRange = { min: underlyingPrice * 0.5, max: underlyingPrice * 1.5, steps: 1000 }
    const payoffData = this.calculatePayoffDiagram(legs, priceRange, underlyingPrice)
    
    // Find break-even points where payoff crosses zero
    const breakEvenPoints: number[] = []
    let previousPayoff = payoffData[0].payoff
    
    for (let i = 1; i < payoffData.length; i++) {
      const currentPayoff = payoffData[i].payoff
      
      if ((previousPayoff < 0 && currentPayoff >= 0) || (previousPayoff > 0 && currentPayoff <= 0)) {
        // Linear interpolation to find exact break-even
        const t = Math.abs(previousPayoff) / (Math.abs(previousPayoff) + Math.abs(currentPayoff))
        const breakEvenPrice = payoffData[i-1].price + t * (payoffData[i].price - payoffData[i-1].price)
        breakEvenPoints.push(breakEvenPrice)
      }
      
      previousPayoff = currentPayoff
    }
    
    // Find max profit and loss ranges
    const maxProfit = Math.max(...payoffData.map(p => p.payoff))
    const maxLoss = Math.min(...payoffData.map(p => p.payoff))
    
    const maxProfitPrices = payoffData.filter(p => Math.abs(p.payoff - maxProfit) < 0.01)
    const maxLossPrices = payoffData.filter(p => Math.abs(p.payoff - maxLoss) < 0.01)
    
    const maxProfitRange = maxProfitPrices.length > 1 ? 
      [Math.min(...maxProfitPrices.map(p => p.price)), Math.max(...maxProfitPrices.map(p => p.price))] as [number, number] : 
      undefined
    
    const maxLossRange = maxLossPrices.length > 1 ? 
      [Math.min(...maxLossPrices.map(p => p.price)), Math.max(...maxLossPrices.map(p => p.price))] as [number, number] : 
      undefined
    
    // Find upper and lower break-even points
    const sortedBreakEvens = breakEvenPoints.sort((a, b) => a - b)
    const lowerBreakEven = sortedBreakEvens[0]
    const upperBreakEven = sortedBreakEvens[sortedBreakEvens.length - 1]
    
    return {
      upperBreakEven,
      lowerBreakEven,
      maxProfitRange,
      maxLossRange
    }
  }

  /**
   * Calculate time decay analysis
   */
  private calculateTimeDecayAnalysis(
    legs: StrategyLeg[],
    underlyingPrice: number,
    riskFreeRate: number,
    dividendYield: number
  ) {
    const now = new Date()
    const criticalTimePoints: string[] = []
    
    let totalDailyTheta = 0
    let totalWeeklyTheta = 0
    
    for (const leg of legs) {
      const expiration = new Date(leg.expirationDate)
      const daysToExpiration = Math.ceil((expiration.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
      
      // Add critical time points
      if (daysToExpiration <= 30) {
        criticalTimePoints.push(`${daysToExpiration} days to expiration`)
      }
      
      // Calculate theta decay
      const timeToExpiration = daysToExpiration / 365
      const pricingInput: OptionPricingInput = {
        underlyingPrice,
        strikePrice: leg.strikePrice,
        timeToExpiration,
        riskFreeRate,
        volatility: this.getImpliedVolatility(leg),
        optionType: leg.optionType,
        dividendYield
      }
      
      const greeks = this.pricingEngine.calculate(pricingInput).greeks
      const thetaMultiplier = leg.side === 'LONG' ? 1 : -1
      
      totalDailyTheta += greeks.theta * leg.size * thetaMultiplier
      totalWeeklyTheta += greeks.theta * leg.size * thetaMultiplier * 7
    }
    
    return {
      dailyTheta: totalDailyTheta,
      weeklyTheta: totalWeeklyTheta,
      criticalTimePoints: [...new Set(criticalTimePoints)]
    }
  }

  /**
   * Calculate volatility analysis
   */
  private calculateVolatilityAnalysis(
    legs: StrategyLeg[],
    underlyingPrice: number,
    riskFreeRate: number,
    dividendYield: number
  ) {
    let totalVega = 0
    const volatilities: number[] = []
    
    for (const leg of legs) {
      const timeToExpiration = this.calculateTimeToExpiration(leg.expirationDate)
      const pricingInput: OptionPricingInput = {
        underlyingPrice,
        strikePrice: leg.strikePrice,
        timeToExpiration,
        riskFreeRate,
        volatility: this.getImpliedVolatility(leg),
        optionType: leg.optionType,
        dividendYield
      }
      
      const greeks = this.pricingEngine.calculate(pricingInput).greeks
      const vegaMultiplier = leg.side === 'LONG' ? 1 : -1
      
      totalVega += greeks.vega * leg.size * vegaMultiplier
      volatilities.push(this.getImpliedVolatility(leg))
    }
    
    const minVol = Math.min(...volatilities)
    const maxVol = Math.max(...volatilities)
    const avgVol = volatilities.reduce((sum, vol) => sum + vol, 0) / volatilities.length
    
    // Calculate volatility skew (simplified)
    const volatilitySkew = maxVol - minVol
    
    return {
      vegaExposure: totalVega,
      impliedVolatilityRange: [minVol, maxVol] as [number, number],
      volatilitySkew
    }
  }

  /**
   * Determine optimal market conditions for the strategy
   */
  private determineMarketConditions(strategy: Omit<OptionsStrategy, 'id' | 'breakEvenAnalysis' | 'greeks' | 'timeDecayAnalysis' | 'volatilityAnalysis' | 'marketConditions'>) {
    const conditions = {
      bullish: false,
      bearish: false,
      neutral: false,
      highVolatility: false,
      lowVolatility: false,
      trendFollowing: false,
      meanReverting: false
    }
    
    // Analyze strategy type
    switch (strategy.type) {
      case 'directional':
        if (strategy.legs.some(leg => leg.optionType === 'CALL' && leg.side === 'LONG')) {
          conditions.bullish = true
        } else if (strategy.legs.some(leg => leg.optionType === 'PUT' && leg.side === 'LONG')) {
          conditions.bearish = true
        }
        conditions.trendFollowing = true
        break
        
      case 'volatility':
        conditions.highVolatility = strategy.legs.some(leg => leg.side === 'LONG')
        conditions.lowVolatility = strategy.legs.some(leg => leg.side === 'SHORT')
        conditions.meanReverting = true
        break
        
      case 'income':
        conditions.neutral = true
        conditions.lowVolatility = true
        conditions.meanReverting = true
        break
        
      case 'hedging':
        conditions.neutral = true
        break
        
      case 'arbitrage':
        conditions.neutral = true
        conditions.lowVolatility = true
        break
    }
    
    return conditions
  }

  /**
   * Calculate probability of price at given level
   */
  private calculatePriceProbability(
    targetPrice: number,
    currentPrice: number,
    volatility: number,
    timeToExpiration: number
  ): number {
    const logReturn = Math.log(targetPrice / currentPrice)
    const sigma = volatility * Math.sqrt(timeToExpiration)
    const d1 = logReturn / sigma
    
    // Using normal distribution approximation
    return (1 / Math.sqrt(2 * Math.PI)) * Math.exp(-0.5 * d1 * d1) / sigma
  }

  /**
   * Get implied volatility for a leg
   */
  private getImpliedVolatility(leg: StrategyLeg): number {
    // In a real implementation, this would fetch from market data
    // For now, we'll use a simplified calculation
    const moneyness = leg.strikePrice / 100000 // Simplified assumption
    return 0.3 + Math.abs(moneyness - 1) * 0.2
  }

  /**
   * Calculate time to expiration in years
   */
  private calculateTimeToExpiration(expirationDate: string): number {
    const exp = new Date(expirationDate)
    const now = new Date()
    const diffTime = exp.getTime() - now.getTime()
    return Math.max(0, diffTime / (1000 * 60 * 60 * 24 * 365))
  }

  /**
   * Generate unique strategy ID
   */
  private generateStrategyId(strategy: Omit<OptionsStrategy, 'id' | 'breakEvenAnalysis' | 'greeks' | 'timeDecayAnalysis' | 'volatilityAnalysis' | 'marketConditions'>): string {
    const legHash = strategy.legs.map(leg => 
      `${leg.optionType}_${leg.strikePrice}_${leg.side}_${leg.size}`
    ).join('_')
    
    return `${strategy.name}_${legHash}_${Date.now()}`
  }

  /**
   * Compare multiple strategies
   */
  compareStrategies(strategies: OptionsStrategy[]): StrategyComparison {
    const comparisonMetrics = strategies.map(strategy => ({
      strategyId: strategy.id,
      riskAdjustedReturn: strategy.maxProfit / Math.abs(strategy.maxLoss),
      capitalEfficiency: strategy.maxProfit / strategy.requiredMargin,
      liquidityScore: this.calculateLiquidityScore(strategy),
      complexityScore: strategy.legs.length,
      executionDifficulty: this.calculateExecutionDifficulty(strategy)
    }))

    // Calculate rankings
    const overallRanking = strategies
      .map(s => s.id)
      .sort((a, b) => {
        const metricsA = comparisonMetrics.find(m => m.strategyId === a)!
        const metricsB = comparisonMetrics.find(m => m.strategyId === b)!
        return (metricsB.riskAdjustedReturn + metricsB.capitalEfficiency) - 
               (metricsA.riskAdjustedReturn + metricsA.capitalEfficiency)
      })

    const riskRanking = strategies
      .map(s => s.id)
      .sort((a, b) => {
        const strategyA = strategies.find(s => s.id === a)!
        const strategyB = strategies.find(s => s.id === b)!
        return strategyA.maxLoss - strategyB.maxLoss
      })

    const returnRanking = strategies
      .map(s => s.id)
      .sort((a, b) => {
        const strategyA = strategies.find(s => s.id === a)!
        const strategyB = strategies.find(s => s.id === b)!
        return strategyB.maxProfit - strategyA.maxProfit
      })

    const complexityRanking = strategies
      .map(s => s.id)
      .sort((a, b) => {
        const metricsA = comparisonMetrics.find(m => m.strategyId === a)!
        const metricsB = comparisonMetrics.find(m => m.strategyId === b)!
        return metricsA.complexityScore - metricsB.complexityScore
      })

    // Determine best strategy and recommendation
    const bestStrategyId = overallRanking[0]
    const bestStrategy = strategies.find(s => s.id === bestStrategyId)!
    
    let riskProfile: 'conservative' | 'moderate' | 'aggressive' = 'moderate'
    if (bestStrategy.maxLoss > -bestStrategy.maxProfit * 0.5) {
      riskProfile = 'conservative'
    } else if (bestStrategy.maxLoss < -bestStrategy.maxProfit * 2) {
      riskProfile = 'aggressive'
    }

    return {
      strategies,
      comparisonMetrics: comparisonMetrics[0], // Simplified for this example
      ranking: {
        overall: overallRanking,
        byRisk: riskRanking,
        byReturn: returnRanking,
        byComplexity: complexityRanking
      },
      recommendation: {
        bestStrategy: bestStrategyId,
        reasoning: `Selected based on optimal risk-adjusted return of ${comparisonMetrics[0].riskAdjustedReturn.toFixed(2)} and capital efficiency of ${comparisonMetrics[0].capitalEfficiency.toFixed(2)}`,
        riskProfile
      }
    }
  }

  /**
   * Calculate liquidity score for a strategy
   */
  private calculateLiquidityScore(strategy: OptionsStrategy): number {
    let score = 0
    
    for (const leg of strategy.legs) {
      const daysToExpiration = this.calculateTimeToExpiration(leg.expirationDate) * 365
      
      // Higher score for more liquid options
      if (daysToExpiration > 30 && daysToExpiration < 90) {
        score += 0.3
      }
      
      // Higher score for at-the-money options
      const moneyness = leg.strikePrice / 100000 // Simplified
      if (moneyness > 0.9 && moneyness < 1.1) {
        score += 0.2
      }
    }
    
    return Math.min(1, score / strategy.legs.length)
  }

  /**
   * Calculate execution difficulty
   */
  private calculateExecutionDifficulty(strategy: OptionsStrategy): number {
    // Base difficulty from number of legs
    let difficulty = strategy.legs.length * 0.2
    
    // Additional complexity for different types
    if (strategy.type === 'arbitrage') difficulty += 0.3
    if (strategy.type === 'volatility') difficulty += 0.2
    
    return Math.min(1, difficulty)
  }
}

// Factory function to create options strategy analyzer
export function createOptionsStrategyAnalyzer(): OptionsStrategyAnalyzer {
  return new OptionsStrategyAnalyzer()
}