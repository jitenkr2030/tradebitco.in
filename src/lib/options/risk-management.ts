/**
 * Options Risk Management System
 * 
 * Advanced risk management specifically for options trading portfolios
 * including VaR calculations, Greeks analysis, and position limits
 */

import { OptionType, OrderSide } from '@prisma/client'
import { OptionPricingEngine, OptionPricingInput, OptionGreeks } from './pricing-models'
import { createAdvancedRiskManagementSystem } from '../risk-management'

export interface OptionsPosition {
  id: string
  symbol: string
  optionType: OptionType
  strikePrice: number
  expirationDate: string
  side: 'LONG' | 'SHORT'
  size: number
  entryPrice: number
  currentPrice: number
  underlyingPrice: number
  impliedVolatility: number
}

export interface OptionsPortfolio {
  positions: OptionsPosition[]
  totalValue: number
  cashBalance: number
  marginUsed: number
  marginAvailable: number
}

export interface OptionsRiskMetrics {
  portfolioDelta: number
  portfolioGamma: number
  portfolioTheta: number
  portfolioVega: number
  portfolioRho: number
  portfolioIV: number
  var95: number // 95% Value at Risk
  var99: number // 99% Value at Risk
  expectedShortfall: number
  maxLoss: number
  concentrationRisk: number
  liquidityRisk: number
  timeDecayRisk: number
  volatilityRisk: number
  overallRiskScore: number
  riskLevel: 'low' | 'medium' | 'high' | 'extreme'
}

export interface OptionsRiskLimits {
  maxPortfolioDelta: number
  maxPortfolioGamma: number
  maxPortfolioTheta: number
  maxPortfolioVega: number
  maxPositionSize: number
  maxNotionalValue: number
  maxMarginUsage: number
  maxConcentration: number
  maxIVExposure: number
  varLimit: number
}

export interface OptionsRiskAlert {
  id: string
  type: 'greek_exposure' | 'var_breach' | 'margin_call' | 'concentration' | 'liquidity' | 'time_decay'
  severity: 'low' | 'medium' | 'high' | 'critical'
  message: string
  timestamp: Date
  positionId?: string
  recommendation: string
}

export interface HedgeRecommendation {
  id: string
  positionId: string
  hedgeType: 'delta_hedge' | 'gamma_hedge' | 'vega_hedge' | 'theta_hedge'
  recommendedAction: string
  hedgeRatio: number
  expectedCost: number
  riskReduction: number
  priority: 'low' | 'medium' | 'high'
}

export class OptionsRiskManager {
  private riskLimits: OptionsRiskLimits
  private alerts: OptionsRiskAlert[] = []
  private portfolio: OptionsPortfolio
  private pricingEngine: typeof OptionPricingEngine
  private generalRiskManager: any

  constructor(
    portfolio: OptionsPortfolio,
    riskLimits: Partial<OptionsRiskLimits> = {}
  ) {
    this.portfolio = portfolio
    this.pricingEngine = OptionPricingEngine
    this.generalRiskManager = createAdvancedRiskManagementSystem()
    
    // Default risk limits
    this.riskLimits = {
      maxPortfolioDelta: 100,
      maxPortfolioGamma: 10,
      maxPortfolioTheta: -50,
      maxPortfolioVega: 1000,
      maxPositionSize: 50,
      maxNotionalValue: 1000000,
      maxMarginUsage: 0.8,
      maxConcentration: 0.3,
      maxIVExposure: 0.5,
      varLimit: 50000,
      ...riskLimits
    }
  }

  /**
   * Calculate comprehensive options risk metrics
   */
  calculateRiskMetrics(): OptionsRiskMetrics {
    const portfolioGreeks = this.calculatePortfolioGreeks()
    const varMetrics = this.calculateVaR()
    const concentrationRisk = this.calculateConcentrationRisk()
    const liquidityRisk = this.calculateLiquidityRisk()
    const timeDecayRisk = this.calculateTimeDecayRisk()
    const volatilityRisk = this.calculateVolatilityRisk()

    // Calculate overall risk score
    const overallRiskScore = this.calculateOverallRiskScore({
      portfolioGreeks,
      varMetrics,
      concentrationRisk,
      liquidityRisk,
      timeDecayRisk,
      volatilityRisk
    })

    const riskLevel = this.assessRiskLevel(overallRiskScore)

    return {
      portfolioDelta: portfolioGreeks.delta,
      portfolioGamma: portfolioGreeks.gamma,
      portfolioTheta: portfolioGreeks.theta,
      portfolioVega: portfolioGreeks.vega,
      portfolioRho: portfolioGreeks.rho,
      portfolioIV: portfolioGreeks.impliedVolatility,
      var95: varMetrics.var95,
      var99: varMetrics.var99,
      expectedShortfall: varMetrics.expectedShortfall,
      maxLoss: varMetrics.maxLoss,
      concentrationRisk,
      liquidityRisk,
      timeDecayRisk,
      volatilityRisk,
      overallRiskScore,
      riskLevel
    }
  }

  /**
   * Calculate portfolio Greeks
   */
  private calculatePortfolioGreeks(): OptionGreeks {
    let totalDelta = 0
    let totalGamma = 0
    let totalTheta = 0
    let totalVega = 0
    let totalRho = 0
    let totalIV = 0
    let totalWeight = 0

    for (const position of this.portfolio.positions) {
      const greeks = this.calculatePositionGreeks(position)
      const weight = Math.abs(position.size * position.currentPrice)
      
      totalDelta += position.side === 'LONG' ? greeks.delta : -greeks.delta
      totalGamma += position.side === 'LONG' ? greeks.gamma : -greeks.gamma
      totalTheta += position.side === 'LONG' ? greeks.theta : -greeks.theta
      totalVega += position.side === 'LONG' ? greeks.vega : -greeks.vega
      totalRho += position.side === 'LONG' ? greeks.rho : -greeks.rho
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
   * Calculate Greeks for a single position
   */
  private calculatePositionGreeks(position: OptionsPosition): OptionGreeks {
    const timeToExpiration = this.calculateTimeToExpiration(position.expirationDate)
    
    const pricingInput: OptionPricingInput = {
      underlyingPrice: position.underlyingPrice,
      strikePrice: position.strikePrice,
      timeToExpiration,
      riskFreeRate: 0.02, // 2% risk-free rate
      volatility: position.impliedVolatility,
      optionType: position.optionType
    }

    return this.pricingEngine.calculate(pricingInput).greeks
  }

  /**
   * Calculate Value at Risk (VaR) using Monte Carlo simulation
   */
  private calculateVaR() {
    const simulations = 10000
    const timeHorizon = 1 // 1 day
    const confidenceLevels = [0.95, 0.99]
    
    const portfolioValues: number[] = []
    let maxLoss = 0

    // Simulate portfolio value changes
    for (let i = 0; i < simulations; i++) {
      let portfolioValue = 0
      
      for (const position of this.portfolio.positions) {
        // Simulate underlying price movement
        const priceShock = this.gaussianRandom() * 0.02 // 2% daily volatility
        const simulatedPrice = position.underlyingPrice * (1 + priceShock)
        
        // Simulate volatility shock
        const volShock = this.gaussianRandom() * 0.1 // 10% vol volatility
        const simulatedVol = Math.max(0.01, position.impliedVolatility * (1 + volShock))
        
        // Calculate new option price
        const timeToExpiration = this.calculateTimeToExpiration(position.expirationDate)
        const pricingInput: OptionPricingInput = {
          underlyingPrice: simulatedPrice,
          strikePrice: position.strikePrice,
          timeToExpiration: Math.max(0.001, timeToExpiration - timeHorizon/365),
          riskFreeRate: 0.02,
          volatility: simulatedVol,
          optionType: position.optionType
        }
        
        const newPrice = this.pricingEngine.calculate(pricingInput).premium
        const positionValue = position.side === 'LONG' ? 
          position.size * newPrice * 100 : 
          -position.size * newPrice * 100
        
        portfolioValue += positionValue
      }
      
      portfolioValues.push(portfolioValue)
      maxLoss = Math.min(maxLoss, portfolioValue)
    }

    // Sort portfolio values for VaR calculation
    portfolioValues.sort((a, b) => a - b)
    
    const var95 = Math.abs(portfolioValues[Math.floor(simulations * 0.05)])
    const var99 = Math.abs(portfolioValues[Math.floor(simulations * 0.01)])
    
    // Calculate Expected Shortfall (CVaR)
    const var95Index = Math.floor(simulations * 0.05)
    const tailLosses = portfolioValues.slice(0, var95Index)
    const expectedShortfall = Math.abs(tailLosses.reduce((sum, loss) => sum + loss, 0) / tailLosses.length)

    return {
      var95,
      var99,
      expectedShortfall,
      maxLoss: Math.abs(maxLoss)
    }
  }

  /**
   * Calculate concentration risk
   */
  private calculateConcentrationRisk(): number {
    const positionValues = this.portfolio.positions.map(p => 
      Math.abs(p.size * p.currentPrice * 100)
    )
    const totalValue = positionValues.reduce((sum, value) => sum + value, 0)
    
    if (totalValue === 0) return 0
    
    // Calculate Herfindahl-Hirschman Index (HHI)
    const hhi = positionValues.reduce((sum, value) => {
      const share = value / totalValue
      return sum + share * share
    }, 0)
    
    return hhi
  }

  /**
   * Calculate liquidity risk
   */
  private calculateLiquidityRisk(): number {
    let totalLiquidityRisk = 0
    let totalWeight = 0

    for (const position of this.portfolio.positions) {
      const daysToExpiration = this.calculateTimeToExpiration(position.expirationDate) * 365
      const moneyness = position.underlyingPrice / position.strikePrice
      
      // Higher risk for options close to expiration or far from ATM
      const liquidityScore = this.calculateLiquidityScore(daysToExpiration, moneyness, position.impliedVolatility)
      const weight = Math.abs(position.size * position.currentPrice * 100)
      
      totalLiquidityRisk += liquidityScore * weight
      totalWeight += weight
    }

    return totalWeight > 0 ? totalLiquidityRisk / totalWeight : 0
  }

  /**
   * Calculate time decay risk
   */
  private calculateTimeDecayRisk(): number {
    let totalThetaRisk = 0
    let totalWeight = 0

    for (const position of this.portfolio.positions) {
      const daysToExpiration = this.calculateTimeToExpiration(position.expirationDate) * 365
      
      // Higher risk for options with less than 30 days to expiration
      const timeRisk = daysToExpiration < 30 ? (30 - daysToExpiration) / 30 : 0
      const weight = Math.abs(position.size * position.currentPrice * 100)
      
      totalThetaRisk += timeRisk * weight
      totalWeight += weight
    }

    return totalWeight > 0 ? totalThetaRisk / totalWeight : 0
  }

  /**
   * Calculate volatility risk
   */
  private calculateVolatilityRisk(): number {
    let totalVolatilityRisk = 0
    let totalWeight = 0

    for (const position of this.portfolio.positions) {
      const vega = this.calculatePositionGreeks(position).vega
      const iv = position.impliedVolatility
      
      // Higher risk for high IV positions
      const volRisk = Math.min(1, iv / 0.5) // Normalize to 0-1 range
      const weight = Math.abs(vega * position.size)
      
      totalVolatilityRisk += volRisk * weight
      totalWeight += weight
    }

    return totalWeight > 0 ? totalVolatilityRisk / totalWeight : 0
  }

  /**
   * Calculate liquidity score based on days to expiration, moneyness, and IV
   */
  private calculateLiquidityScore(daysToExpiration: number, moneyness: number, iv: number): number {
    let score = 0
    
    // Time component
    if (daysToExpiration < 7) score += 0.4
    else if (daysToExpiration < 30) score += 0.2
    
    // Moneyness component
    if (moneyness < 0.8 || moneyness > 1.2) score += 0.3
    
    // Volatility component
    if (iv > 0.8) score += 0.3
    
    return Math.min(1, score)
  }

  /**
   * Calculate overall risk score
   */
  private calculateOverallRiskScore(metrics: any): number {
    let score = 0
    
    // Greeks exposure (30%)
    score += Math.min(1, Math.abs(metrics.portfolioDelta) / this.riskLimits.maxPortfolioDelta) * 0.3
    score += Math.min(1, Math.abs(metrics.portfolioGamma) / this.riskLimits.maxPortfolioGamma) * 0.1
    score += Math.min(1, Math.abs(metrics.portfolioTheta) / Math.abs(this.riskLimits.maxPortfolioTheta)) * 0.1
    score += Math.min(1, Math.abs(metrics.portfolioVega) / this.riskLimits.maxPortfolioVega) * 0.1
    
    // VaR (20%)
    score += Math.min(1, metrics.varMetrics.var95 / this.riskLimits.varLimit) * 0.2
    
    // Concentration risk (15%)
    score += metrics.concentrationRisk * 0.15
    
    // Liquidity risk (10%)
    score += metrics.liquidityRisk * 0.1
    
    // Time decay risk (5%)
    score += metrics.timeDecayRisk * 0.05
    
    return Math.min(100, score * 100)
  }

  /**
   * Assess risk level based on score
   */
  private assessRiskLevel(score: number): 'low' | 'medium' | 'high' | 'extreme' {
    if (score < 25) return 'low'
    if (score < 50) return 'medium'
    if (score < 75) return 'high'
    return 'extreme'
  }

  /**
   * Check risk limits and generate alerts
   */
  checkRiskLimits(): OptionsRiskAlert[] {
    const alerts: OptionsRiskAlert[] = []
    const metrics = this.calculateRiskMetrics()

    // Check Greek limits
    if (Math.abs(metrics.portfolioDelta) > this.riskLimits.maxPortfolioDelta) {
      alerts.push({
        id: `delta_${Date.now()}`,
        type: 'greek_exposure',
        severity: 'high',
        message: `Portfolio delta ${metrics.portfolioDelta.toFixed(2)} exceeds limit of ${this.riskLimits.maxPortfolioDelta}`,
        timestamp: new Date(),
        recommendation: 'Consider delta hedging or reducing position sizes'
      })
    }

    if (Math.abs(metrics.portfolioGamma) > this.riskLimits.maxPortfolioGamma) {
      alerts.push({
        id: `gamma_${Date.now()}`,
        type: 'greek_exposure',
        severity: 'medium',
        message: `Portfolio gamma ${metrics.portfolioGamma.toFixed(2)} exceeds limit of ${this.riskLimits.maxPortfolioGamma}`,
        timestamp: new Date(),
        recommendation: 'Consider gamma hedging or reducing near-term positions'
      })
    }

    if (Math.abs(metrics.portfolioTheta) > Math.abs(this.riskLimits.maxPortfolioTheta)) {
      alerts.push({
        id: `theta_${Date.now()}`,
        type: 'time_decay',
        severity: 'medium',
        message: `Portfolio theta ${metrics.portfolioTheta.toFixed(2)} exceeds limit of ${this.riskLimits.maxPortfolioTheta}`,
        timestamp: new Date(),
        recommendation: 'Consider rolling positions or reducing short-term exposure'
      })
    }

    if (Math.abs(metrics.portfolioVega) > this.riskLimits.maxPortfolioVega) {
      alerts.push({
        id: `vega_${Date.now()}`,
        type: 'greek_exposure',
        severity: 'medium',
        message: `Portfolio vega ${metrics.portfolioVega.toFixed(2)} exceeds limit of ${this.riskLimits.maxPortfolioVega}`,
        timestamp: new Date(),
        recommendation: 'Consider vega hedging or reducing high-IV positions'
      })
    }

    // Check VaR limits
    if (metrics.var95 > this.riskLimits.varLimit) {
      alerts.push({
        id: `var_${Date.now()}`,
        type: 'var_breach',
        severity: 'high',
        message: `95% VaR ${metrics.var95.toFixed(2)} exceeds limit of ${this.riskLimits.varLimit}`,
        timestamp: new Date(),
        recommendation: 'Reduce portfolio size or implement hedging strategies'
      })
    }

    // Check concentration risk
    if (metrics.concentrationRisk > this.riskLimits.maxConcentration) {
      alerts.push({
        id: `concentration_${Date.now()}`,
        type: 'concentration',
        severity: 'medium',
        message: `Concentration risk ${metrics.concentrationRisk.toFixed(2)} exceeds limit of ${this.riskLimits.maxConcentration}`,
        timestamp: new Date(),
        recommendation: 'Diversify across different strikes and expirations'
      })
    }

    // Check margin usage
    const marginUsage = this.portfolio.marginUsed / (this.portfolio.marginUsed + this.portfolio.marginAvailable)
    if (marginUsage > this.riskLimits.maxMarginUsage) {
      alerts.push({
        id: `margin_${Date.now()}`,
        type: 'margin_call',
        severity: 'critical',
        message: `Margin usage ${(marginUsage * 100).toFixed(1)}% exceeds limit of ${(this.riskLimits.maxMarginUsage * 100).toFixed(1)}%`,
        timestamp: new Date(),
        recommendation: 'Add margin or reduce positions immediately'
      })
    }

    this.alerts = [...this.alerts, ...alerts]
    return alerts
  }

  /**
   * Generate hedge recommendations
   */
  generateHedgeRecommendations(): HedgeRecommendation[] {
    const recommendations: HedgeRecommendation[] = []
    const metrics = this.calculateRiskMetrics()

    // Delta hedging recommendations
    if (Math.abs(metrics.portfolioDelta) > this.riskLimits.maxPortfolioDelta * 0.8) {
      const hedgeRatio = Math.min(1, Math.abs(metrics.portfolioDelta) / this.riskLimits.maxPortfolioDelta)
      
      recommendations.push({
        id: `delta_hedge_${Date.now()}`,
        positionId: 'portfolio',
        hedgeType: 'delta_hedge',
        recommendedAction: metrics.portfolioDelta > 0 ? 
          'Sell underlying asset or buy puts' : 
          'Buy underlying asset or sell puts',
        hedgeRatio,
        expectedCost: Math.abs(metrics.portfolioDelta) * 100, // Simplified cost calculation
        riskReduction: hedgeRatio * 0.8,
        priority: 'high'
      })
    }

    // Vega hedging recommendations
    if (Math.abs(metrics.portfolioVega) > this.riskLimits.maxPortfolioVega * 0.8) {
      const hedgeRatio = Math.min(1, Math.abs(metrics.portfolioVega) / this.riskLimits.maxPortfolioVega)
      
      recommendations.push({
        id: `vega_hedge_${Date.now()}`,
        positionId: 'portfolio',
        hedgeType: 'vega_hedge',
        recommendedAction: metrics.portfolioVega > 0 ? 
          'Sell options with high vega' : 
          'Buy options with high vega',
        hedgeRatio,
        expectedCost: Math.abs(metrics.portfolioVega) * 50, // Simplified cost calculation
        riskReduction: hedgeRatio * 0.7,
        priority: 'medium'
      })
    }

    return recommendations.sort((a, b) => {
      const priorityOrder = { high: 3, medium: 2, low: 1 }
      return priorityOrder[b.priority] - priorityOrder[a.priority]
    })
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
   * Generate random number from normal distribution
   */
  private gaussianRandom(): number {
    const u1 = Math.random()
    const u2 = Math.random()
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
  }

  /**
   * Update portfolio
   */
  updatePortfolio(newPortfolio: OptionsPortfolio) {
    this.portfolio = newPortfolio
  }

  /**
   * Update risk limits
   */
  updateRiskLimits(newLimits: Partial<OptionsRiskLimits>) {
    this.riskLimits = { ...this.riskLimits, ...newLimits }
  }

  /**
   * Get current alerts
   */
  getAlerts(): OptionsRiskAlert[] {
    return this.alerts
  }

  /**
   * Clear alerts
   */
  clearAlerts() {
    this.alerts = []
  }

  /**
   * Get risk limits
   */
  getRiskLimits(): OptionsRiskLimits {
    return this.riskLimits
  }
}

// Factory function to create options risk manager
export function createOptionsRiskManager(
  portfolio: OptionsPortfolio,
  riskLimits?: Partial<OptionsRiskLimits>
): OptionsRiskManager {
  return new OptionsRiskManager(portfolio, riskLimits)
}