/**
 * Futures and Margin Trading System
 * 
 * Comprehensive futures trading with leverage, liquidation protection,
 * funding rates, and advanced margin management
 */

import { OrderSide, OrderType } from '@prisma/client'

export interface FuturesPosition {
  id: string
  symbol: string
  side: 'LONG' | 'SHORT'
  size: number
  entryPrice: number
  markPrice: number
  indexPrice: number
  liquidationPrice: number
  bankruptcyPrice: number
  leverage: number
  margin: number
  initialMargin: number
  maintenanceMargin: number
  unrealizedPnl: number
  realizedPnl: number
  roe: number
  marginMode: 'ISOLATED' | 'CROSS'
  positionMode: 'HEDGE' | 'ONE_WAY'
  fundingFee: number
  createdAt: Date
  updatedAt: Date
}

export interface MarginAccount {
  id: string
  userId: string
  exchangeAccountId: string
  totalWalletBalance: number
  availableBalance: number
  totalUnrealizedProfit: number
  totalMarginBalance: number
  totalInitialMargin: number
  totalMaintenanceMargin: number
  totalPositionInitialMargin: number
  totalPositionMaintenanceMargin: number
  totalOpenOrderInitialMargin: number
  crossWalletBalance: number
  crossUnrealizedPnl: number
  maxWithdrawAmount: number
  marginRatio: number
  maintenanceMarginRatio: number
  marginCallStatus: 'NORMAL' | 'MARGIN_CALL' | 'LIQUIDATION'
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
}

export interface FundingRate {
  symbol: string
  fundingRate: number
  markPrice: number
  indexPrice: number
  nextFundingTime: Date
  fundingInterval: number // in hours
  estimatedFunding: number
  cumulativeFundingRate: number
  lastFundingRate: number
  fundingRateHistory: Array<{
    timestamp: Date
    fundingRate: number
    markPrice: number
  }>
}

export interface LiquidationOrder {
  id: string
  positionId: string
  symbol: string
  side: 'LONG' | 'SHORT'
  size: number
  liquidationPrice: number
  bankruptcyPrice: number
  estimatedLoss: number
  liquidationMethod: 'MARKET' | 'LIMIT' | 'TWAP'
  status: 'PENDING' | 'EXECUTING' | 'COMPLETED' | 'FAILED'
  createdAt: Date
  executedAt?: Date
}

export interface MarginCall {
  id: string
  userId: string
  accountId: string
  marginRatio: number
  maintenanceMarginRatio: number
  requiredMargin: number
  availableMargin: number
  deficit: number
  status: 'ACTIVE' | 'RESOLVED' | 'LIQUIDATED'
  createdAt: Date
  resolvedAt?: Date
  actions: Array<{
    type: 'DEPOSIT' | 'CLOSE_POSITION' | 'REDUCE_LEVERAGE' | 'ADD_COLLATERAL'
    amount?: number
    positionId?: string
    timestamp: Date
  }>
}

export interface LeverageConfig {
  symbol: string
  maxLeverage: number
  maintenanceMarginRate: number
  initialMarginRate: number
  tieredLeverage: Array<{
    notionalValue: number
    maxLeverage: number
    maintenanceMarginRate: number
  }>
}

export interface FuturesOrderRequest {
  symbol: string
  side: OrderSide
  type: OrderType
  amount: number
  price?: number
  stopPrice?: number
  leverage: number
  marginMode: 'ISOLATED' | 'CROSS'
  positionMode: 'HEDGE' | 'ONE_WAY'
  reduceOnly: boolean
  timeInForce?: 'GTC' | 'IOC' | 'FOK'
  takeProfit?: number
  stopLoss?: number
  postOnly?: boolean
  hidden?: boolean
  icebergQty?: number
}

export interface FuturesOrderResult {
  orderId: string
  positionId?: string
  executedPrice: number
  executedAmount: number
  fee: number
  status: 'FILLED' | 'PARTIALLY_FILLED' | 'OPEN' | 'CANCELED'
  marginUsed: number
  liquidationPrice: number
  markPrice: number
}

export class FuturesMarginTradingEngine {
  private marginAccounts: Map<string, MarginAccount> = new Map()
  private positions: Map<string, FuturesPosition[]> = new Map()
  private fundingRates: Map<string, FundingRate> = new Map()
  private leverageConfigs: Map<string, LeverageConfig> = new Map()
  private liquidationOrders: Map<string, LiquidationOrder[]> = new Map()
  private marginCalls: Map<string, MarginCall[]> = new Map()

  constructor() {
    this.initializeLeverageConfigs()
    this.initializeFundingRates()
  }

  /**
   * Place a futures order with margin and leverage
   */
  async placeOrder(
    userId: string,
    accountId: string,
    orderRequest: FuturesOrderRequest
  ): Promise<FuturesOrderResult> {
    // Validate order parameters
    this.validateOrder(orderRequest)

    // Get margin account
    const marginAccount = this.getOrCreateMarginAccount(userId, accountId)
    
    // Calculate required margin
    const requiredMargin = this.calculateRequiredMargin(orderRequest)
    
    // Check available balance
    if (marginAccount.availableBalance < requiredMargin) {
      throw new Error('Insufficient margin balance')
    }

    // Get current mark price
    const markPrice = this.getMarkPrice(orderRequest.symbol)
    
    // Calculate liquidation price
    const liquidationPrice = this.calculateLiquidationPrice(
      orderRequest,
      markPrice,
      marginAccount
    )

    // Simulate order execution (in real implementation, this would call exchange API)
    const executedPrice = orderRequest.type === 'MARKET' ? 
      this.getMarketPrice(orderRequest.symbol, orderRequest.side) : 
      orderRequest.price!

    const executedAmount = orderRequest.amount
    const fee = executedAmount * executedPrice * 0.0002 // 0.02% fee

    // Update position
    const position = this.updatePosition(
      userId,
      accountId,
      orderRequest,
      executedPrice,
      executedAmount,
      liquidationPrice
    )

    // Update margin account
    this.updateMarginAccount(marginAccount, requiredMargin, fee)

    // Check for margin calls
    this.checkMarginCall(userId, accountId)

    return {
      orderId: this.generateOrderId(),
      positionId: position?.id,
      executedPrice,
      executedAmount,
      fee,
      status: 'FILLED',
      marginUsed: requiredMargin,
      liquidationPrice,
      markPrice
    }
  }

  /**
   * Calculate liquidation price for a position
   */
  calculateLiquidationPrice(
    orderRequest: FuturesOrderRequest,
    markPrice: number,
    marginAccount: MarginAccount
  ): number {
    const leverageConfig = this.leverageConfigs.get(orderRequest.symbol)
    if (!leverageConfig) {
      throw new Error(`No leverage configuration found for ${orderRequest.symbol}`)
    }

    const { maintenanceMarginRate } = leverageConfig
    const { leverage, side, amount } = orderRequest
    
    // Calculate position value
    const positionValue = amount * markPrice
    
    // Calculate maintenance margin
    const maintenanceMargin = positionValue * maintenanceMarginRate
    
    // Calculate liquidation price based on position side
    if (side === 'BUY') {
      // Long position
      const liquidationPrice = markPrice * (1 - (1 / leverage) + maintenanceMarginRate)
      return Math.max(0.01, liquidationPrice)
    } else {
      // Short position
      const liquidationPrice = markPrice * (1 + (1 / leverage) - maintenanceMarginRate)
      return Math.max(0.01, liquidationPrice)
    }
  }

  /**
   * Calculate required margin for an order
   */
  calculateRequiredMargin(orderRequest: FuturesOrderRequest): number {
    const leverageConfig = this.leverageConfigs.get(orderRequest.symbol)
    if (!leverageConfig) {
      throw new Error(`No leverage configuration found for ${orderRequest.symbol}`)
    }

    const markPrice = this.getMarkPrice(orderRequest.symbol)
    const positionValue = orderRequest.amount * markPrice
    
    // Apply tiered leverage if applicable
    let applicableLeverage = orderRequest.leverage
    for (const tier of leverageConfig.tieredLeverage) {
      if (positionValue <= tier.notionalValue) {
        applicableLeverage = Math.min(applicableLeverage, tier.maxLeverage)
        break
      }
    }

    const initialMarginRate = 1 / applicableLeverage
    return positionValue * initialMarginRate
  }

  /**
   * Update or create position
   */
  private updatePosition(
    userId: string,
    accountId: string,
    orderRequest: FuturesOrderRequest,
    executedPrice: number,
    executedAmount: number,
    liquidationPrice: number
  ): FuturesPosition | null {
    const positionKey = `${userId}_${accountId}`
    let positions = this.positions.get(positionKey) || []
    
    // Find existing position for the same symbol and side
    const existingPositionIndex = positions.findIndex(p => 
      p.symbol === orderRequest.symbol && 
      p.side === (orderRequest.side === 'BUY' ? 'LONG' : 'SHORT')
    )

    if (existingPositionIndex >= 0) {
      // Update existing position
      const existingPosition = positions[existingPositionIndex]
      
      if (orderRequest.reduceOnly) {
        // Reduce position
        if (executedAmount > existingPosition.size) {
          throw new Error('Reduce-only order exceeds position size')
        }
        
        existingPosition.size -= executedAmount
        existingPosition.realizedPnl += this.calculateRealizedPnl(
          existingPosition,
          executedPrice,
          executedAmount
        )
        
        if (existingPosition.size === 0) {
          positions.splice(existingPositionIndex, 1)
        }
      } else {
        // Increase position
        const totalSize = existingPosition.size + executedAmount
        const totalValue = (existingPosition.size * existingPosition.entryPrice) + 
                          (executedAmount * executedPrice)
        
        existingPosition.entryPrice = totalValue / totalSize
        existingPosition.size = totalSize
        existingPosition.liquidationPrice = liquidationPrice
        existingPosition.leverage = orderRequest.leverage
      }
      
      existingPosition.markPrice = this.getMarkPrice(orderRequest.symbol)
      existingPosition.indexPrice = this.getIndexPrice(orderRequest.symbol)
      existingPosition.unrealizedPnl = this.calculateUnrealizedPnl(existingPosition)
      existingPosition.roe = this.calculateROE(existingPosition)
      existingPosition.updatedAt = new Date()
      
      this.positions.set(positionKey, positions)
      return existingPosition
    } else if (!orderRequest.reduceOnly) {
      // Create new position
      const newPosition: FuturesPosition = {
        id: this.generatePositionId(),
        symbol: orderRequest.symbol,
        side: orderRequest.side === 'BUY' ? 'LONG' : 'SHORT',
        size: executedAmount,
        entryPrice: executedPrice,
        markPrice: this.getMarkPrice(orderRequest.symbol),
        indexPrice: this.getIndexPrice(orderRequest.symbol),
        liquidationPrice,
        bankruptcyPrice: this.calculateBankruptcyPrice(orderRequest, executedPrice),
        leverage: orderRequest.leverage,
        margin: this.calculateRequiredMargin(orderRequest),
        initialMargin: this.calculateRequiredMargin(orderRequest),
        maintenanceMargin: this.calculateMaintenanceMargin(orderRequest),
        unrealizedPnl: 0,
        realizedPnl: 0,
        roe: 0,
        marginMode: orderRequest.marginMode,
        positionMode: orderRequest.positionMode,
        fundingFee: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      }
      
      positions.push(newPosition)
      this.positions.set(positionKey, positions)
      return newPosition
    }
    
    return null
  }

  /**
   * Calculate bankruptcy price
   */
  private calculateBankruptcyPrice(orderRequest: FuturesOrderRequest, entryPrice: number): number {
    if (orderRequest.side === 'BUY') {
      return entryPrice * (1 - (1 / orderRequest.leverage))
    } else {
      return entryPrice * (1 + (1 / orderRequest.leverage))
    }
  }

  /**
   * Calculate maintenance margin
   */
  private calculateMaintenanceMargin(orderRequest: FuturesOrderRequest): number {
    const leverageConfig = this.leverageConfigs.get(orderRequest.symbol)
    if (!leverageConfig) return 0
    
    const markPrice = this.getMarkPrice(orderRequest.symbol)
    const positionValue = orderRequest.amount * markPrice
    return positionValue * leverageConfig.maintenanceMarginRate
  }

  /**
   * Calculate unrealized PnL
   */
  private calculateUnrealizedPnl(position: FuturesPosition): number {
    if (position.side === 'LONG') {
      return (position.markPrice - position.entryPrice) * position.size
    } else {
      return (position.entryPrice - position.markPrice) * position.size
    }
  }

  /**
   * Calculate realized PnL
   */
  private calculateRealizedPnl(
    position: FuturesPosition,
    exitPrice: number,
    exitAmount: number
  ): number {
    if (position.side === 'LONG') {
      return (exitPrice - position.entryPrice) * exitAmount
    } else {
      return (position.entryPrice - exitPrice) * exitAmount
    }
  }

  /**
   * Calculate Return on Equity (ROE)
   */
  private calculateROE(position: FuturesPosition): number {
    if (position.margin === 0) return 0
    return (position.unrealizedPnl / position.margin) * 100
  }

  /**
   * Update margin account
   */
  private updateMarginAccount(
    marginAccount: MarginAccount,
    requiredMargin: number,
    fee: number
  ): void {
    marginAccount.totalInitialMargin += requiredMargin
    marginAccount.availableBalance -= (requiredMargin + fee)
    marginAccount.maxWithdrawAmount = marginAccount.availableBalance
    
    // Update margin ratio
    marginAccount.marginRatio = marginAccount.totalMaintenanceMargin / 
                               marginAccount.totalMarginBalance
    
    // Update risk level
    marginAccount.riskLevel = this.assessRiskLevel(marginAccount.marginRatio)
    
    // Update margin call status
    marginAccount.marginCallStatus = this.assessMarginCallStatus(marginAccount)
  }

  /**
   * Check for margin calls
   */
  private checkMarginCall(userId: string, accountId: string): void {
    const marginAccount = this.marginAccounts.get(`${userId}_${accountId}`)
    if (!marginAccount) return
    
    const marginRatio = marginAccount.marginRatio
    const maintenanceRatio = marginAccount.maintenanceMarginRatio
    
    if (marginRatio >= maintenanceRatio * 0.9) {
      // Margin call threshold (90% of maintenance margin)
      const marginCall: MarginCall = {
        id: this.generateMarginCallId(),
        userId,
        accountId,
        marginRatio,
        maintenanceMarginRatio: maintenanceRatio,
        requiredMargin: marginAccount.totalMaintenanceMargin,
        availableMargin: marginAccount.availableBalance,
        deficit: marginAccount.totalMaintenanceMargin - marginAccount.availableBalance,
        status: 'ACTIVE',
        createdAt: new Date(),
        actions: []
      }
      
      const key = `${userId}_${accountId}`
      const calls = this.marginCalls.get(key) || []
      calls.push(marginCall)
      this.marginCalls.set(key, calls)
    }
  }

  /**
   * Process funding rates
   */
  async processFundingRates(): Promise<void> {
    const now = new Date()
    
    for (const [symbol, fundingRate] of this.fundingRates) {
      if (now >= fundingRate.nextFundingTime) {
        // Apply funding to all positions
        for (const [positionKey, positions] of this.positions) {
          for (const position of positions) {
            if (position.symbol === symbol) {
              const fundingFee = this.calculateFundingFee(position, fundingRate)
              position.fundingFee += fundingFee
              
              // Update margin account
              const [userId, accountId] = positionKey.split('_')
              const marginAccount = this.marginAccounts.get(positionKey)
              if (marginAccount) {
                marginAccount.totalUnrealizedProfit -= fundingFee
                marginAccount.totalMarginBalance -= fundingFee
                marginAccount.availableBalance -= fundingFee
              }
            }
          }
        }
        
        // Update next funding time
        fundingRate.nextFundingTime = new Date(
          now.getTime() + fundingRate.fundingInterval * 60 * 60 * 1000
        )
        
        // Update funding rate history
        fundingRate.fundingRateHistory.push({
          timestamp: now,
          fundingRate: fundingRate.fundingRate,
          markPrice: fundingRate.markPrice
        })
        
        // Keep only last 24 hours of history
        if (fundingRate.fundingRateHistory.length > 24) {
          fundingRate.fundingRateHistory = fundingRate.fundingRateHistory.slice(-24)
        }
      }
    }
  }

  /**
   * Calculate funding fee for a position
   */
  private calculateFundingFee(position: FuturesPosition, fundingRate: FundingRate): number {
    const positionValue = position.size * position.markPrice
    return positionValue * fundingRate.fundingRate
  }

  /**
   * Check for liquidation
   */
  async checkLiquidations(): Promise<LiquidationOrder[]> {
    const liquidations: LiquidationOrder[] = []
    
    for (const [positionKey, positions] of this.positions) {
      const marginAccount = this.marginAccounts.get(positionKey)
      if (!marginAccount) continue
      
      for (const position of positions) {
        const currentPrice = this.getMarkPrice(position.symbol)
        
        // Check if position should be liquidated
        if ((position.side === 'LONG' && currentPrice <= position.liquidationPrice) ||
            (position.side === 'SHORT' && currentPrice >= position.liquidationPrice)) {
          
          const liquidationOrder: LiquidationOrder = {
            id: this.generateLiquidationOrderId(),
            positionId: position.id,
            symbol: position.symbol,
            side: position.side,
            size: position.size,
            liquidationPrice: position.liquidationPrice,
            bankruptcyPrice: position.bankruptcyPrice,
            estimatedLoss: Math.abs(position.size * (position.liquidationPrice - position.markPrice)),
            liquidationMethod: 'MARKET',
            status: 'PENDING',
            createdAt: new Date()
          }
          
          liquidations.push(liquidationOrder)
          
          // Add to liquidation orders
          const key = `${positionKey}_${position.symbol}`
          const orders = this.liquidationOrders.get(key) || []
          orders.push(liquidationOrder)
          this.liquidationOrders.set(key, orders)
        }
      }
    }
    
    return liquidations
  }

  /**
   * Execute liquidation
   */
  async executeLiquidation(liquidationOrder: LiquidationOrder): Promise<void> {
    liquidationOrder.status = 'EXECUTING'
    
    try {
      // Simulate liquidation execution
      const liquidationPrice = this.getMarketPrice(
        liquidationOrder.symbol,
        liquidationOrder.side === 'LONG' ? 'SELL' : 'BUY'
      )
      
      // Find and remove position
      for (const [positionKey, positions] of this.positions) {
        const positionIndex = positions.findIndex(p => p.id === liquidationOrder.positionId)
        if (positionIndex >= 0) {
          const position = positions[positionIndex]
          
          // Calculate final loss
          const actualLoss = liquidationOrder.side === 'LONG' ?
            (position.entryPrice - liquidationPrice) * position.size :
            (liquidationPrice - position.entryPrice) * position.size
          
          // Update margin account
          const marginAccount = this.marginAccounts.get(positionKey)
          if (marginAccount) {
            marginAccount.totalUnrealizedProfit -= actualLoss
            marginAccount.totalMarginBalance -= actualLoss
            marginAccount.totalInitialMargin -= position.initialMargin
            marginAccount.totalMaintenanceMargin -= position.maintenanceMargin
          }
          
          // Remove position
          positions.splice(positionIndex, 1)
          if (positions.length === 0) {
            this.positions.delete(positionKey)
          }
          
          break
        }
      }
      
      liquidationOrder.status = 'COMPLETED'
      liquidationOrder.executedAt = new Date()
    } catch (error) {
      liquidationOrder.status = 'FAILED'
      console.error('Liquidation execution failed:', error)
    }
  }

  /**
   * Assess risk level
   */
  private assessRiskLevel(marginRatio: number): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' {
    if (marginRatio < 0.5) return 'LOW'
    if (marginRatio < 0.8) return 'MEDIUM'
    if (marginRatio < 0.95) return 'HIGH'
    return 'CRITICAL'
  }

  /**
   * Assess margin call status
   */
  private assessMarginCallStatus(marginAccount: MarginAccount): 'NORMAL' | 'MARGIN_CALL' | 'LIQUIDATION' {
    if (marginAccount.marginRatio >= marginAccount.maintenanceMarginRatio) {
      return 'LIQUIDATION'
    }
    if (marginAccount.marginRatio >= marginAccount.maintenanceMarginRatio * 0.9) {
      return 'MARGIN_CALL'
    }
    return 'NORMAL'
  }

  /**
   * Validate order parameters
   */
  private validateOrder(orderRequest: FuturesOrderRequest): void {
    if (orderRequest.amount <= 0) {
      throw new Error('Amount must be positive')
    }
    
    if (orderRequest.leverage <= 0) {
      throw new Error('Leverage must be positive')
    }
    
    if (orderRequest.type === 'LIMIT' && !orderRequest.price) {
      throw new Error('Limit orders require a price')
    }
    
    if ((orderRequest.type === 'STOP' || orderRequest.type === 'STOP_LIMIT') && !orderRequest.stopPrice) {
      throw new Error('Stop orders require a stop price')
    }
    
    const leverageConfig = this.leverageConfigs.get(orderRequest.symbol)
    if (!leverageConfig) {
      throw new Error(`No leverage configuration found for ${orderRequest.symbol}`)
    }
    
    if (orderRequest.leverage > leverageConfig.maxLeverage) {
      throw new Error(`Leverage exceeds maximum allowed for ${orderRequest.symbol}`)
    }
  }

  /**
   * Get or create margin account
   */
  private getOrCreateMarginAccount(userId: string, accountId: string): MarginAccount {
    const key = `${userId}_${accountId}`
    let marginAccount = this.marginAccounts.get(key)
    
    if (!marginAccount) {
      marginAccount = {
        id: this.generateAccountId(),
        userId,
        exchangeAccountId: accountId,
        totalWalletBalance: 10000, // Default balance
        availableBalance: 10000,
        totalUnrealizedProfit: 0,
        totalMarginBalance: 10000,
        totalInitialMargin: 0,
        totalMaintenanceMargin: 0,
        totalPositionInitialMargin: 0,
        totalPositionMaintenanceMargin: 0,
        totalOpenOrderInitialMargin: 0,
        crossWalletBalance: 10000,
        crossUnrealizedPnl: 0,
        maxWithdrawAmount: 10000,
        marginRatio: 0,
        maintenanceMarginRatio: 0.004, // 0.4%
        marginCallStatus: 'NORMAL',
        riskLevel: 'LOW'
      }
      this.marginAccounts.set(key, marginAccount)
    }
    
    return marginAccount
  }

  /**
   * Initialize leverage configurations
   */
  private initializeLeverageConfigs(): void {
    const configs: LeverageConfig[] = [
      {
        symbol: 'BTCUSDT',
        maxLeverage: 125,
        maintenanceMarginRate: 0.004,
        initialMarginRate: 0.008,
        tieredLeverage: [
          { notionalValue: 50000, maxLeverage: 125, maintenanceMarginRate: 0.004 },
          { notionalValue: 250000, maxLeverage: 100, maintenanceMarginRate: 0.005 },
          { notionalValue: 1000000, maxLeverage: 50, maintenanceMarginRate: 0.006 },
          { notionalValue: 5000000, maxLeverage: 25, maintenanceMarginRate: 0.01 },
          { notionalValue: 10000000, maxLeverage: 10, maintenanceMarginRate: 0.025 }
        ]
      },
      {
        symbol: 'ETHUSDT',
        maxLeverage: 100,
        maintenanceMarginRate: 0.005,
        initialMarginRate: 0.01,
        tieredLeverage: [
          { notionalValue: 25000, maxLeverage: 100, maintenanceMarginRate: 0.005 },
          { notionalValue: 100000, maxLeverage: 50, maintenanceMarginRate: 0.006 },
          { notionalValue: 500000, maxLeverage: 25, maintenanceMarginRate: 0.008 },
          { notionalValue: 2000000, maxLeverage: 10, maintenanceMarginRate: 0.015 }
        ]
      }
    ]
    
    configs.forEach(config => {
      this.leverageConfigs.set(config.symbol, config)
    })
  }

  /**
   * Initialize funding rates
   */
  private initializeFundingRates(): void {
    const fundingRates: FundingRate[] = [
      {
        symbol: 'BTCUSDT',
        fundingRate: 0.0001, // 0.01%
        markPrice: 43250,
        indexPrice: 43245,
        nextFundingTime: new Date(Date.now() + 8 * 60 * 60 * 1000), // 8 hours
        fundingInterval: 8,
        estimatedFunding: 0.43,
        cumulativeFundingRate: 0.025,
        lastFundingRate: 0.00008,
        fundingRateHistory: []
      },
      {
        symbol: 'ETHUSDT',
        fundingRate: 0.0002, // 0.02%
        markPrice: 2250,
        indexPrice: 2248,
        nextFundingTime: new Date(Date.now() + 8 * 60 * 60 * 1000),
        fundingInterval: 8,
        estimatedFunding: 0.45,
        cumulativeFundingRate: 0.035,
        lastFundingRate: 0.00015,
        fundingRateHistory: []
      }
    ]
    
    fundingRates.forEach(rate => {
      this.fundingRates.set(rate.symbol, rate)
    })
  }

  /**
   * Helper methods
   */
  private getMarkPrice(symbol: string): number {
    const fundingRate = this.fundingRates.get(symbol)
    return fundingRate?.markPrice || 0
  }

  private getIndexPrice(symbol: string): number {
    const fundingRate = this.fundingRates.get(symbol)
    return fundingRate?.indexPrice || 0
  }

  private getMarketPrice(symbol: string, side: OrderSide): number {
    const markPrice = this.getMarkPrice(symbol)
    const spread = 0.001 // 0.1% spread
    return side === 'BUY' ? markPrice * (1 + spread) : markPrice * (1 - spread)
  }

  private generateOrderId(): string {
    return `order_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  private generatePositionId(): string {
    return `pos_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  private generateAccountId(): string {
    return `acc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  private generateMarginCallId(): string {
    return `mc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  private generateLiquidationOrderId(): string {
    return `liq_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  /**
   * Get margin account
   */
  getMarginAccount(userId: string, accountId: string): MarginAccount | undefined {
    return this.marginAccounts.get(`${userId}_${accountId}`)
  }

  /**
   * Get positions
   */
  getPositions(userId: string, accountId: string): FuturesPosition[] {
    return this.positions.get(`${userId}_${accountId}`) || []
  }

  /**
   * Get funding rate
   */
  getFundingRate(symbol: string): FundingRate | undefined {
    return this.fundingRates.get(symbol)
  }

  /**
   * Get margin calls
   */
  getMarginCalls(userId: string, accountId: string): MarginCall[] {
    return this.marginCalls.get(`${userId}_${accountId}`) || []
  }

  /**
   * Get liquidation orders
   */
  getLiquidationOrders(userId: string, accountId: string): LiquidationOrder[] {
    const orders: LiquidationOrder[] = []
    for (const [key, orderList] of this.liquidationOrders) {
      if (key.startsWith(`${userId}_${accountId}`)) {
        orders.push(...orderList)
      }
    }
    return orders
  }
}

// Factory function to create futures margin trading engine
export function createFuturesMarginTradingEngine(): FuturesMarginTradingEngine {
  return new FuturesMarginTradingEngine()
}