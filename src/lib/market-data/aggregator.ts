/**
 * Real-time Market Data Aggregation System
 * 
 * Multi-exchange data normalization, aggregation, and distribution
 * with WebSocket support and real-time processing
 */

import { EventEmitter } from 'events'

export interface MarketData {
  symbol: string
  exchange: string
  timestamp: Date
  price: number
  bid: number
  ask: number
  bidSize: number
  askSize: number
  volume24h: number
  change24h: number
  changePercent24h: number
  high24h: number
  low24h: number
  lastTrade: {
    price: number
    size: number
    timestamp: Date
    side: 'buy' | 'sell'
  }
  orderBook: {
    bids: Array<[number, number]>
    asks: Array<[number, number]>
    timestamp: Date
  }
  trades: Array<{
    price: number
    size: number
    timestamp: Date
    side: 'buy' | 'sell'
    exchange: string
  }>
}

export interface NormalizedMarketData {
  symbol: string
  timestamp: Date
  aggregatedPrice: number
  weightedPrice: number
  volumeWeightedPrice: number
  medianPrice: number
  priceSpread: number
  liquidityScore: number
  exchangeCount: number
  exchanges: Array<{
    name: string
    price: number
    volume24h: number
    weight: number
    latency: number
    lastUpdate: Date
  }>
  orderBook: {
    bids: Array<[number, number]>
    asks: Array<[number, number]>
    depth: number
    spread: number
    timestamp: Date
  }
  recentTrades: Array<{
    price: number
    size: number
    timestamp: Date
    side: 'buy' | 'sell'
    exchange: string
  }>
  metrics: {
    priceVolatility: number
    volumeVolatility: number
    liquidityScore: number
    arbitrageOpportunity: number
    marketEfficiency: number
  }
}

export interface ExchangeConfig {
  name: string
  enabled: boolean
  weight: number
  latency: number
  reliability: number
  supportedSymbols: string[]
  apiEndpoints: {
    ticker: string
    orderBook: string
    trades: string
  }
  rateLimits: {
    requestsPerMinute: number
    requestsPerSecond: number
  }
}

export interface AggregationConfig {
  symbols: string[]
  updateInterval: number // in milliseconds
  priceTolerance: number
  volumeWeight: number
  latencyWeight: number
  reliabilityWeight: number
  enableArbitrageDetection: boolean
  enableLiquidityAnalysis: boolean
  enableVolatilityCalculation: boolean
  cacheTTL: number // in milliseconds
}

export interface ArbitrageOpportunity {
  id: string
  symbol: string
  buyExchange: string
  sellExchange: string
  buyPrice: number
  sellPrice: number
  spread: number
  spreadPercent: number
  estimatedProfit: number
  volume: number
  confidence: number
  timestamp: Date
  expiresAt: Date
}

export class MarketDataAggregator extends EventEmitter {
  private marketData: Map<string, Map<string, MarketData>> = new Map() // symbol -> exchange -> data
  private normalizedData: Map<string, NormalizedMarketData> = new Map()
  private exchangeConfigs: Map<string, ExchangeConfig> = new Map()
  private aggregationConfig: AggregationConfig
  private connections: Map<string, any> = new Map()
  private cache: Map<string, { data: NormalizedMarketData; timestamp: Date }> = new Map()
  private arbitrageOpportunities: Map<string, ArbitrageOpportunity> = new Map()
  private updateIntervals: Map<string, NodeJS.Timeout> = new Map()
  private isRunning: boolean = false

  constructor(config: AggregationConfig) {
    super()
    this.aggregationConfig = config
    this.initializeExchangeConfigs()
    this.startAggregation()
  }

  /**
   * Initialize exchange configurations
   */
  private initializeExchangeConfigs(): void {
    const exchanges: ExchangeConfig[] = [
      {
        name: 'binance',
        enabled: true,
        weight: 0.3,
        latency: 50,
        reliability: 0.98,
        supportedSymbols: ['BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'ADAUSDT', 'SOLUSDT'],
        apiEndpoints: {
          ticker: '/api/v3/ticker/24hr',
          orderBook: '/api/v3/depth',
          trades: '/api/v3/trades'
        },
        rateLimits: {
          requestsPerMinute: 1200,
          requestsPerSecond: 20
        }
      },
      {
        name: 'coinbase',
        enabled: true,
        weight: 0.25,
        latency: 80,
        reliability: 0.95,
        supportedSymbols: ['BTC-USD', 'ETH-USD', 'BNB-USD', 'ADA-USD', 'SOL-USD'],
        apiEndpoints: {
          ticker: '/products/{symbol}/ticker',
          orderBook: '/products/{symbol}/book',
          trades: '/products/{symbol}/trades'
        },
        rateLimits: {
          requestsPerMinute: 300,
          requestsPerSecond: 5
        }
      },
      {
        name: 'kraken',
        enabled: true,
        weight: 0.2,
        latency: 120,
        reliability: 0.92,
        supportedSymbols: ['XXBTZUSD', 'XETHZUSD', 'BNBUSD', 'ADAUSD', 'SOLUSD'],
        apiEndpoints: {
          ticker: '/0/public/Ticker',
          orderBook: '/0/public/Depth',
          trades: '/0/public/Trades'
        },
        rateLimits: {
          requestsPerMinute: 150,
          requestsPerSecond: 3
        }
      },
      {
        name: 'bybit',
        enabled: true,
        weight: 0.15,
        latency: 100,
        reliability: 0.90,
        supportedSymbols: ['BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'ADAUSDT', 'SOLUSDT'],
        apiEndpoints: {
          ticker: '/v2/public/tickers',
          orderBook: '/v2/public/orderBook/L2',
          trades: '/v2/public/trading-records'
        },
        rateLimits: {
          requestsPerMinute: 600,
          requestsPerSecond: 10
        }
      },
      {
        name: 'ftx',
        enabled: true,
        weight: 0.1,
        latency: 150,
        reliability: 0.88,
        supportedSymbols: ['BTC/USD', 'ETH/USD', 'BNB/USD', 'ADA/USD', 'SOL/USD'],
        apiEndpoints: {
          ticker: '/markets/{symbol}/ticker',
          orderBook: '/markets/{symbol}/orderbook',
          trades: '/markets/{symbol}/trades'
        },
        rateLimits: {
          requestsPerMinute: 300,
          requestsPerSecond: 5
        }
      }
    ]

    exchanges.forEach(config => {
      this.exchangeConfigs.set(config.name, config)
    })
  }

  /**
   * Start market data aggregation
   */
  private startAggregation(): void {
    if (this.isRunning) return

    this.isRunning = true

    // Start data collection for each symbol
    this.aggregationConfig.symbols.forEach(symbol => {
      this.startSymbolAggregation(symbol)
    })

    // Start periodic cleanup
    setInterval(() => {
      this.cleanup()
    }, 60000) // Cleanup every minute

    console.log('Market data aggregation started')
  }

  /**
   * Start aggregation for a specific symbol
   */
  private startSymbolAggregation(symbol: string): void {
    const interval = setInterval(async () => {
      try {
        await this.aggregateSymbolData(symbol)
      } catch (error) {
        console.error(`Error aggregating data for ${symbol}:`, error)
      }
    }, this.aggregationConfig.updateInterval)

    this.updateIntervals.set(symbol, interval)
  }

  /**
   * Aggregate data for a specific symbol
   */
  private async aggregateSymbolData(symbol: string): Promise<void> {
    const exchangeData = new Map<string, MarketData>()
    
    // Collect data from all exchanges
    for (const [exchangeName, config] of this.exchangeConfigs) {
      if (!config.enabled || !config.supportedSymbols.includes(symbol)) {
        continue
      }

      try {
        const data = await this.fetchExchangeData(exchangeName, symbol)
        if (data) {
          exchangeData.set(exchangeName, data)
        }
      } catch (error) {
        console.error(`Error fetching data from ${exchangeName} for ${symbol}:`, error)
      }
    }

    // Store raw data
    this.marketData.set(symbol, exchangeData)

    // Normalize and aggregate data
    const normalizedData = this.normalizeMarketData(symbol, exchangeData)
    this.normalizedData.set(symbol, normalizedData)

    // Cache the result
    this.cache.set(symbol, {
      data: normalizedData,
      timestamp: new Date()
    })

    // Emit update event
    this.emit('marketDataUpdate', { symbol, data: normalizedData })

    // Check for arbitrage opportunities
    if (this.aggregationConfig.enableArbitrageDetection) {
      this.checkArbitrageOpportunities(symbol, normalizedData)
    }
  }

  /**
   * Fetch data from a specific exchange
   */
  private async fetchExchangeData(exchangeName: string, symbol: string): Promise<MarketData | null> {
    const config = this.exchangeConfigs.get(exchangeName)
    if (!config) return null

    // Simulate API call with latency
    await this.sleep(config.latency + Math.random() * 50)

    // Generate mock market data
    const basePrice = this.getBasePrice(symbol)
    const priceVariation = (Math.random() - 0.5) * 100
    const price = Math.max(0.01, basePrice + priceVariation)

    const marketData: MarketData = {
      symbol,
      exchange: exchangeName,
      timestamp: new Date(),
      price,
      bid: price * (1 - Math.random() * 0.001),
      ask: price * (1 + Math.random() * 0.001),
      bidSize: Math.random() * 1000,
      askSize: Math.random() * 1000,
      volume24h: Math.random() * 1000000,
      change24h: (Math.random() - 0.5) * 0.1,
      changePercent24h: (Math.random() - 0.5) * 10,
      high24h: price * (1 + Math.random() * 0.05),
      low24h: price * (1 - Math.random() * 0.05),
      lastTrade: {
        price,
        size: Math.random() * 10,
        timestamp: new Date(),
        side: Math.random() > 0.5 ? 'buy' : 'sell'
      },
      orderBook: this.generateOrderBook(price),
      trades: this.generateRecentTrades(price, exchangeName)
    }

    return marketData
  }

  /**
   * Normalize market data from multiple exchanges
   */
  private normalizeMarketData(symbol: string, exchangeData: Map<string, MarketData>): NormalizedMarketData {
    const exchanges = Array.from(exchangeData.values())
    
    if (exchanges.length === 0) {
      throw new Error(`No data available for symbol ${symbol}`)
    }

    // Calculate various price metrics
    const prices = exchanges.map(d => d.price)
    const volumes = exchanges.map(d => d.volume24h)
    const weights = exchanges.map(d => {
      const config = this.exchangeConfigs.get(d.exchange)!
      return config.weight * (d.volume24h / Math.max(...volumes))
    })

    const aggregatedPrice = this.calculateWeightedAverage(prices, weights)
    const volumeWeightedPrice = this.calculateVolumeWeightedAverage(exchanges)
    const medianPrice = this.calculateMedian(prices)
    const priceSpread = Math.max(...prices) - Math.min(...prices)

    // Calculate exchange-specific metrics
    const exchangeDetails = exchanges.map(exchange => {
      const config = this.exchangeConfigs.get(exchange.exchange)!
      return {
        name: exchange.exchange,
        price: exchange.price,
        volume24h: exchange.volume24h,
        weight: weights[exchanges.indexOf(exchange)],
        latency: config.latency,
        lastUpdate: exchange.timestamp
      }
    })

    // Aggregate order books
    const aggregatedOrderBook = this.aggregateOrderBooks(exchanges)

    // Aggregate recent trades
    const recentTrades = this.aggregateTrades(exchanges)

    // Calculate market metrics
    const metrics = this.calculateMarketMetrics(exchanges, aggregatedPrice)

    return {
      symbol,
      timestamp: new Date(),
      aggregatedPrice,
      weightedPrice: aggregatedPrice,
      volumeWeightedPrice,
      medianPrice,
      priceSpread,
      liquidityScore: metrics.liquidityScore,
      exchangeCount: exchanges.length,
      exchanges: exchangeDetails,
      orderBook: aggregatedOrderBook,
      recentTrades,
      metrics
    }
  }

  /**
   * Calculate weighted average
   */
  private calculateWeightedAverage(values: number[], weights: number[]): number {
    const totalWeight = weights.reduce((sum, weight) => sum + weight, 0)
    const weightedSum = values.reduce((sum, value, index) => sum + (value * weights[index]), 0)
    return weightedSum / totalWeight
  }

  /**
   * Calculate volume-weighted average price
   */
  private calculateVolumeWeightedAverage(exchanges: MarketData[]): number {
    const totalVolume = exchanges.reduce((sum, exchange) => sum + exchange.volume24h, 0)
    const weightedSum = exchanges.reduce((sum, exchange) => sum + (exchange.price * exchange.volume24h), 0)
    return weightedSum / totalVolume
  }

  /**
   * Calculate median
   */
  private calculateMedian(values: number[]): number {
    const sorted = [...values].sort((a, b) => a - b)
    const mid = Math.floor(sorted.length / 2)
    return sorted.length % 2 === 0 ? 
      (sorted[mid - 1] + sorted[mid]) / 2 : 
      sorted[mid]
  }

  /**
   * Aggregate order books from multiple exchanges
   */
  private aggregateOrderBooks(exchanges: MarketData[]): NormalizedMarketData['orderBook'] {
    const allBids: Array<[number, number]> = []
    const allAsks: Array<[number, number]> = []

    exchanges.forEach(exchange => {
      allBids.push(...exchange.orderBook.bids)
      allAsks.push(...exchange.orderBook.asks)
    })

    // Sort and aggregate same price levels
    const aggregatedBids = this.aggregatePriceLevels(allBids.sort((a, b) => b[0] - a[0]))
    const aggregatedAsks = this.aggregatePriceLevels(allAsks.sort((a, b) => a[0] - b[0]))

    const spread = aggregatedAsks[0]?.[0] - aggregatedBids[0]?.[0] || 0

    return {
      bids: aggregatedBids.slice(0, 50), // Top 50 levels
      asks: aggregatedAsks.slice(0, 50),
      depth: aggregatedBids.length + aggregatedAsks.length,
      spread,
      timestamp: new Date()
    }
  }

  /**
   * Aggregate price levels
   */
  private aggregatePriceLevels(levels: Array<[number, number]>): Array<[number, number]> {
    const aggregated = new Map<number, number>()
    
    levels.forEach(([price, size]) => {
      const currentSize = aggregated.get(price) || 0
      aggregated.set(price, currentSize + size)
    })

    return Array.from(aggregated.entries()).sort((a, b) => a[0] - b[0])
  }

  /**
   * Aggregate recent trades
   */
  private aggregateTrades(exchanges: MarketData[]): NormalizedMarketData['recentTrades'] {
    const allTrades = exchanges.flatMap(exchange => exchange.trades)
    
    // Sort by timestamp and return most recent
    return allTrades
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, 100) // Last 100 trades
  }

  /**
   * Calculate market metrics
   */
  private calculateMarketMetrics(exchanges: MarketData[], aggregatedPrice: number): NormalizedMarketData['metrics'] {
    const prices = exchanges.map(d => d.price)
    const volumes = exchanges.map(d => d.volume24h)
    
    // Calculate price volatility
    const meanPrice = prices.reduce((sum, price) => sum + price, 0) / prices.length
    const priceVariance = prices.reduce((sum, price) => sum + Math.pow(price - meanPrice, 2), 0) / prices.length
    const priceVolatility = Math.sqrt(priceVariance) / meanPrice

    // Calculate volume volatility
    const meanVolume = volumes.reduce((sum, volume) => sum + volume, 0) / volumes.length
    const volumeVariance = volumes.reduce((sum, volume) => sum + Math.pow(volume - meanVolume, 2), 0) / volumes.length
    const volumeVolatility = Math.sqrt(volumeVariance) / meanVolume

    // Calculate liquidity score
    const totalBidSize = exchanges.reduce((sum, exchange) => sum + exchange.bidSize, 0)
    const totalAskSize = exchanges.reduce((sum, exchange) => sum + exchange.askSize, 0)
    const liquidityScore = Math.log10(totalBidSize + totalAskSize + 1) / 10

    // Calculate arbitrage opportunity
    const maxPrice = Math.max(...prices)
    const minPrice = Math.min(...prices)
    const arbitrageOpportunity = (maxPrice - minPrice) / minPrice

    // Calculate market efficiency
    const priceSpread = maxPrice - minPrice
    const marketEfficiency = 1 - Math.min(1, priceSpread / aggregatedPrice)

    return {
      priceVolatility,
      volumeVolatility,
      liquidityScore,
      arbitrageOpportunity,
      marketEfficiency
    }
  }

  /**
   * Check for arbitrage opportunities
   */
  private checkArbitrageOpportunities(symbol: string, normalizedData: NormalizedMarketData): void {
    const { exchanges, metrics } = normalizedData
    
    if (metrics.arbitrageOpportunity < this.aggregationConfig.priceTolerance) {
      return
    }

    // Find best buy and sell prices
    const bestBuy = exchanges.reduce((best, current) => 
      current.price < best.price ? current : best
    )
    
    const bestSell = exchanges.reduce((best, current) => 
      current.price > best.price ? current : best
    )

    const spread = bestSell.price - bestBuy.price
    const spreadPercent = spread / bestBuy.price
    const estimatedProfit = spread * Math.min(bestBuy.volume24h, bestSell.volume24h) * 0.001 // Assume 0.1% volume

    if (spreadPercent > this.aggregationConfig.priceTolerance) {
      const opportunity: ArbitrageOpportunity = {
        id: `arb_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        symbol,
        buyExchange: bestBuy.name,
        sellExchange: bestSell.name,
        buyPrice: bestBuy.price,
        sellPrice: bestSell.price,
        spread,
        spreadPercent,
        estimatedProfit,
        volume: Math.min(bestBuy.volume24h, bestSell.volume24h),
        confidence: Math.min(1, spreadPercent / this.aggregationConfig.priceTolerance),
        timestamp: new Date(),
        expiresAt: new Date(Date.now() + 60000) // Expires in 1 minute
      }

      this.arbitrageOpportunities.set(opportunity.id, opportunity)
      this.emit('arbitrageOpportunity', opportunity)
    }
  }

  /**
   * Generate mock order book
   */
  private generateOrderBook(price: number): MarketData['orderBook'] {
    const bids: Array<[number, number]> = []
    const asks: Array<[number, number]> = []

    // Generate bids
    for (let i = 0; i < 20; i++) {
      const bidPrice = price * (1 - (i + 1) * 0.0001)
      const bidSize = Math.random() * 1000
      bids.push([bidPrice, bidSize])
    }

    // Generate asks
    for (let i = 0; i < 20; i++) {
      const askPrice = price * (1 + (i + 1) * 0.0001)
      const askSize = Math.random() * 1000
      asks.push([askPrice, askSize])
    }

    return {
      bids,
      asks,
      timestamp: new Date()
    }
  }

  /**
   * Generate mock recent trades
   */
  private generateRecentTrades(price: number, exchange: string): MarketData['trades'] {
    const trades: MarketData['trades'] = []
    
    for (let i = 0; i < 10; i++) {
      const tradePrice = price * (1 + (Math.random() - 0.5) * 0.001)
      const tradeSize = Math.random() * 10
      const tradeTime = new Date(Date.now() - Math.random() * 3600000) // Within last hour
      
      trades.push({
        price: tradePrice,
        size: tradeSize,
        timestamp: tradeTime,
        side: Math.random() > 0.5 ? 'buy' : 'sell',
        exchange
      })
    }

    return trades.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
  }

  /**
   * Get base price for symbol
   */
  private getBasePrice(symbol: string): number {
    const basePrices: Record<string, number> = {
      'BTCUSDT': 43250,
      'ETHUSDT': 2250,
      'BNBUSDT': 320,
      'ADAUSDT': 0.45,
      'SOLUSDT': 98,
      'BTC-USD': 43250,
      'ETH-USD': 2250,
      'BNB-USD': 320,
      'ADA-USD': 0.45,
      'SOL-USD': 98,
      'XXBTZUSD': 43250,
      'XETHZUSD': 2250,
      'BNBUSD': 320,
      'ADAUSD': 0.45,
      'SOLUSD': 98,
      'BTC/USD': 43250,
      'ETH/USD': 2250,
      'BNB/USD': 320,
      'ADA/USD': 0.45,
      'SOL/USD': 98
    }

    return basePrices[symbol] || 100
  }

  /**
   * Cleanup expired data
   */
  private cleanup(): void {
    const now = Date.now()

    // Clean up cache
    for (const [key, value] of this.cache) {
      if (now - value.timestamp.getTime() > this.aggregationConfig.cacheTTL) {
        this.cache.delete(key)
      }
    }

    // Clean up expired arbitrage opportunities
    for (const [key, opportunity] of this.arbitrageOpportunities) {
      if (now > opportunity.expiresAt.getTime()) {
        this.arbitrageOpportunities.delete(key)
      }
    }
  }

  /**
   * Sleep for specified milliseconds
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  /**
   * Public methods
   */
  getMarketData(symbol: string): NormalizedMarketData | null {
    const cached = this.cache.get(symbol)
    if (cached && Date.now() - cached.timestamp.getTime() < this.aggregationConfig.cacheTTL) {
      return cached.data
    }
    return this.normalizedData.get(symbol) || null
  }

  getAllMarketData(): Map<string, NormalizedMarketData> {
    return new Map(this.normalizedData)
  }

  getExchangeData(symbol: string, exchange: string): MarketData | null {
    const exchangeMap = this.marketData.get(symbol)
    return exchangeMap?.get(exchange) || null
  }

  getArbitrageOpportunities(): ArbitrageOpportunity[] {
    return Array.from(this.arbitrageOpportunities.values())
  }

  getExchangeStatus(): Array<{ name: string; status: 'online' | 'offline'; latency: number; reliability: number }> {
    return Array.from(this.exchangeConfigs.values()).map(config => ({
      name: config.name,
      status: config.enabled ? 'online' : 'offline',
      latency: config.latency,
      reliability: config.reliability
    }))
  }

  updateConfig(newConfig: Partial<AggregationConfig>): void {
    this.aggregationConfig = { ...this.aggregationConfig, ...newConfig }
  }

  addSymbol(symbol: string): void {
    if (!this.aggregationConfig.symbols.includes(symbol)) {
      this.aggregationConfig.symbols.push(symbol)
      this.startSymbolAggregation(symbol)
    }
  }

  removeSymbol(symbol: string): void {
    this.aggregationConfig.symbols = this.aggregationConfig.symbols.filter(s => s !== symbol)
    const interval = this.updateIntervals.get(symbol)
    if (interval) {
      clearInterval(interval)
      this.updateIntervals.delete(symbol)
    }
    this.marketData.delete(symbol)
    this.normalizedData.delete(symbol)
    this.cache.delete(symbol)
  }

  stop(): void {
    this.isRunning = false
    
    // Clear all intervals
    for (const interval of this.updateIntervals.values()) {
      clearInterval(interval)
    }
    this.updateIntervals.clear()

    console.log('Market data aggregation stopped')
  }

  start(): void {
    if (!this.isRunning) {
      this.startAggregation()
    }
  }
}

// Factory function to create market data aggregator
export function createMarketDataAggregator(config: AggregationConfig): MarketDataAggregator {
  return new MarketDataAggregator(config)
}