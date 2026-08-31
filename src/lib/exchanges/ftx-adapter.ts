import { BaseExchangeAdapter } from './base-adapter'
import { 
  ExchangeAdapter, 
  ExchangeConfig, 
  ExchangeCredentials, 
  CreateOrderRequest, 
  CreateOrderResponse,
  Order,
  Trade,
  Ticker,
  OrderBook,
  Candlestick,
  Balance,
  OrderSide,
  OrderType,
  OrderStatus
} from './types'
import crypto from 'crypto'
import WebSocket from 'ws'

export interface FTXCredentials extends ExchangeCredentials {
  apiKey: string
  secret: string
}

export interface FTXConfig extends ExchangeConfig {
  baseUrl: string
  testnet: boolean
  websocketUrl: string
}

interface WebSocketSubscription {
  symbol: string
  channel: string
  callback: (data: any) => void
}

interface FTXWebSocketMessage {
  channel?: string
  type?: string
  data?: any
  market?: string
  [key: string]: any
}

export class FTXAdapter extends BaseExchangeAdapter {
  exchangeName = 'FTX'
  config: FTXConfig = {
    baseUrl: 'https://ftx.com/api',
    testnet: false,
    websocketUrl: 'wss://ftx.com/ws/',
    features: {
      spot: true,
      margin: true,
      futures: true,
      websocket: true,
      historicalData: true,
      oco: true,
      testNet: true
    }
  }

  private ws: WebSocket | null = null
  private subscriptions: Map<string, WebSocketSubscription[]> = new Map()
  private reconnectAttempts: number = 0
  private maxReconnectAttempts: number = 5
  private reconnectInterval: number = 5000
  private isConnected: boolean = false
  private messageQueue: any[] = []
  private authExpiresAt: number = 0

  constructor(credentials: FTXCredentials) {
    super(credentials)
    if (credentials.testnet) {
      this.config.baseUrl = 'https://testnet.ftx.com/api'
      this.config.websocketUrl = 'wss://testnet.ftx.com/ws/'
      this.config.testnet = true
    }
  }

  async initialize(): Promise<void> {
    try {
      // Test connection by getting server time
      const serverTime = await this.getServerTime()
      console.log('FTX adapter initialized successfully')
      
      // Initialize WebSocket connection
      await this.initializeWebSocket()
    } catch (error) {
      throw new Error(`Failed to initialize FTX adapter: ${error.message}`)
    }
  }

  async close(): Promise<void> {
    console.log('FTX adapter closed')
    
    // Close WebSocket connection
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
    
    // Clear subscriptions
    this.subscriptions.clear()
    this.isConnected = false
  }

  private async initializeWebSocket(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(this.config.websocketUrl)
        
        this.ws.on('open', () => {
          console.log('FTX WebSocket connected')
          this.isConnected = true
          this.reconnectAttempts = 0
          
          // Authenticate if credentials are provided
          if (this.credentials.apiKey && this.credentials.secret) {
            this.authenticate()
          }
          
          // Process queued messages
          this.processMessageQueue()
          
          // Resubscribe to all channels
          this.resubscribeAll()
          
          resolve()
        })

        this.ws.on('message', (data: WebSocket.Data) => {
          try {
            const message = JSON.parse(data.toString())
            this.handleWebSocketMessage(message)
          } catch (error) {
            console.error('Error parsing WebSocket message:', error)
          }
        })

        this.ws.on('error', (error) => {
          console.error('FTX WebSocket error:', error)
          if (!this.isConnected) {
            reject(error)
          }
        })

        this.ws.on('close', () => {
          console.log('FTX WebSocket disconnected')
          this.isConnected = false
          this.handleReconnect()
        })

      } catch (error) {
        reject(error)
      }
    })
  }

  private authenticate(): void {
    const credentials = this.credentials as FTXCredentials
    const time = Date.now()
    this.authExpiresAt = time + 10000 // 10 seconds expiration
    
    const signature = crypto
      .createHmac('sha256', credentials.secret)
      .update(`${time}websocket_login`)
      .digest('hex')
    
    const authMessage = {
      op: 'login',
      args: {
        key: credentials.apiKey,
        sign: signature,
        time: time
      }
    }
    
    this.sendWebSocketMessage(authMessage)
  }

  private handleReconnect(): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++
      console.log(`Attempting to reconnect... (${this.reconnectAttempts}/${this.maxReconnectAttempts})`)
      
      setTimeout(() => {
        this.initializeWebSocket().catch(error => {
          console.error('Failed to reconnect:', error)
        })
      }, this.reconnectInterval)
    } else {
      console.error('Max reconnection attempts reached')
    }
  }

  private handleWebSocketMessage(message: FTXWebSocketMessage): void {
    if (message.type === 'subscribed') {
      console.log('Subscription confirmed:', message)
    } else if (message.type === 'unsubscribed') {
      console.log('Unsubscription confirmed:', message)
    } else if (message.type === 'error') {
      console.error('WebSocket error:', message)
    } else if (message.channel) {
      // This is a data message for a specific channel
      this.handleChannelMessage(message)
    }
  }

  private handleChannelMessage(message: FTXWebSocketMessage): void {
    const channel = message.channel
    const market = message.market
    
    if (!market) return
    
    const subscriptionKey = `${market}-${channel}`
    const subscriptions = this.subscriptions.get(subscriptionKey) || []
    
    if (subscriptions.length > 0) {
      if (channel === 'trades') {
        this.handleTradesMessage(message, subscriptions)
      } else if (channel === 'orderbook') {
        this.handleOrderBookMessage(message, subscriptions)
      } else if (channel === 'ticker') {
        this.handleTickerMessage(message, subscriptions)
      } else if (channel === 'fills') {
        this.handleFillsMessage(message, subscriptions)
      } else if (channel === 'orders') {
        this.handleOrdersMessage(message, subscriptions)
      }
    }
  }

  private handleTickerMessage(message: FTXWebSocketMessage, subscriptions: WebSocketSubscription[]): void {
    const data = message.data
    if (!data) return
    
    const ticker: Ticker = {
      symbol: data.name,
      price: this.parseNumber(data.last),
      bid: this.parseNumber(data.bid),
      ask: this.parseNumber(data.ask),
      high: this.parseNumber(data.high),
      low: this.parseNumber(data.low),
      volume: this.parseNumber(data.volumeUsd24h),
      quoteVolume: this.parseNumber(data.volumeUsd24h),
      open: this.parseNumber(data.open),
      timestamp: Date.now(),
      count: 0
    }

    subscriptions.forEach(sub => sub.callback(ticker))
  }

  private handleOrderBookMessage(message: FTXWebSocketMessage, subscriptions: WebSocketSubscription[]): void {
    const data = message.data
    if (!data) return
    
    // For order book updates, fetch the full order book
    const market = message.market
    this.getOrderBook(market).then(orderBook => {
      subscriptions.forEach(sub => sub.callback(orderBook))
    }).catch(error => {
      console.error('Error fetching order book:', error)
    })
  }

  private handleTradesMessage(message: FTXWebSocketMessage, subscriptions: WebSocketSubscription[]): void {
    const data = message.data
    if (!data || !Array.isArray(data)) return
    
    const trades: Trade[] = data.map((trade: any) => ({
      id: trade.id,
      exchangeTradeId: trade.id,
      symbol: message.market,
      side: trade.side as OrderSide,
      amount: this.parseNumber(trade.size),
      price: this.parseNumber(trade.price),
      createdAt: new Date(trade.time)
    }))

    subscriptions.forEach(sub => sub.callback(trades))
  }

  private handleFillsMessage(message: FTXWebSocketMessage, subscriptions: WebSocketSubscription[]): void {
    const data = message.data
    if (!data) return
    
    // Convert fills to trade format
    const trade: Trade = {
      id: data.id,
      exchangeTradeId: data.id,
      symbol: data.market,
      side: data.side as OrderSide,
      amount: this.parseNumber(data.size),
      price: this.parseNumber(data.price),
      fee: this.parseNumber(data.fee),
      feeCurrency: data.feeCurrency,
      createdAt: new Date(data.time)
    }

    subscriptions.forEach(sub => sub.callback([trade]))
  }

  private handleOrdersMessage(message: FTXWebSocketMessage, subscriptions: WebSocketSubscription[]): void {
    const data = message.data
    if (!data) return
    
    // Convert order data to order format
    const order: Order = {
      id: data.id,
      clientOrderId: data.clientId,
      exchangeOrderId: data.id,
      symbol: data.market,
      status: this.mapOrderStatus(data.status),
      side: data.side as OrderSide,
      type: this.mapOrderType(data.type),
      amount: this.parseNumber(data.size),
      filledAmount: this.parseNumber(data.filledSize),
      price: data.price ? this.parseNumber(data.price) : undefined,
      stopPrice: data.triggerPrice ? this.parseNumber(data.triggerPrice) : undefined,
      fee: data.fee ? this.parseNumber(data.fee) : undefined,
      feeCurrency: data.feeCurrency,
      createdAt: new Date(data.createdAt),
      updatedAt: new Date(data.createdAt),
      executedAt: data.filledSize > 0 ? new Date(data.createdAt) : undefined
    }

    subscriptions.forEach(sub => sub.callback(order))
  }

  private processMessageQueue(): void {
    while (this.messageQueue.length > 0) {
      const message = this.messageQueue.shift()
      if (this.ws && this.isConnected) {
        this.ws.send(JSON.stringify(message))
      }
    }
  }

  private sendWebSocketMessage(message: any): void {
    if (this.ws && this.isConnected) {
      this.ws.send(JSON.stringify(message))
    } else {
      this.messageQueue.push(message)
    }
  }

  private resubscribeAll(): void {
    for (const [subscriptionKey, subscriptions] of this.subscriptions.entries()) {
      subscriptions.forEach(sub => {
        this.subscribeToChannel(sub.symbol, sub.channel)
      })
    }
  }

  private subscribeToChannel(market: string, channel: string): void {
    const subscribeMessage = {
      op: 'subscribe',
      channel,
      market
    }
    
    this.sendWebSocketMessage(subscribeMessage)
  }

  private unsubscribeFromChannel(market: string, channel: string): void {
    const unsubscribeMessage = {
      op: 'unsubscribe',
      channel,
      market
    }
    
    this.sendWebSocketMessage(unsubscribeMessage)
  }

  // Market Data Methods
  async getTicker(symbol: string): Promise<Ticker> {
    this.validateSymbol(symbol)
    const formattedSymbol = this.formatSymbol(symbol)
    
    const response = await this.makeRequest({
      method: 'GET',
      url: `/markets/${formattedSymbol}`
    })

    const data = response.result
    return {
      symbol: data.name,
      price: this.parseNumber(data.last),
      bid: this.parseNumber(data.bid),
      ask: this.parseNumber(data.ask),
      high: this.parseNumber(data.high),
      low: this.parseNumber(data.low),
      volume: this.parseNumber(data.volumeUsd24h),
      quoteVolume: this.parseNumber(data.volumeUsd24h),
      open: this.parseNumber(data.open),
      timestamp: Date.now(),
      count: 0
    }
  }

  async getTickers(): Promise<Ticker[]> {
    const response = await this.makeRequest({
      method: 'GET',
      url: '/markets'
    })

    return response.result.map((market: any) => ({
      symbol: market.name,
      price: this.parseNumber(market.last),
      bid: this.parseNumber(market.bid),
      ask: this.parseNumber(market.ask),
      high: this.parseNumber(market.high),
      low: this.parseNumber(market.low),
      volume: this.parseNumber(market.volumeUsd24h),
      quoteVolume: this.parseNumber(market.volumeUsd24h),
      open: this.parseNumber(market.open),
      timestamp: Date.now(),
      count: 0
    }))
  }

  async getOrderBook(symbol: string, limit: number = 100): Promise<OrderBook> {
    this.validateSymbol(symbol)
    const formattedSymbol = this.formatSymbol(symbol)
    
    const response = await this.makeRequest({
      method: 'GET',
      url: `/markets/${formattedSymbol}/orderbook`,
      params: { depth: Math.min(limit, 100) } // FTX max depth is 100
    })

    const bids = response.result.bids.map(([price, quantity]: [string, string]) => ({
      price: this.parseNumber(price),
      quantity: this.parseNumber(quantity)
    }))

    const asks = response.result.asks.map(([price, quantity]: [string, string]) => ({
      price: this.parseNumber(price),
      quantity: this.parseNumber(quantity)
    }))

    return {
      symbol: formattedSymbol,
      bids,
      asks,
      timestamp: Date.now()
    }
  }

  async getCandlesticks(symbol: string, interval: string, limit: number = 500): Promise<Candlestick[]> {
    this.validateSymbol(symbol)
    const formattedSymbol = this.formatSymbol(symbol)
    
    const ftxInterval = this.mapIntervalToFTXInterval(interval)
    const response = await this.makeRequest({
      method: 'GET',
      url: `/markets/${formattedSymbol}/candles/${ftxInterval}`,
      params: { limit: Math.min(limit, 5000) } // FTX max limit is 5000
    })

    return response.result.map((candle: any) => ({
      timestamp: new Date(candle.startTime).getTime(),
      open: this.parseNumber(candle.open),
      high: this.parseNumber(candle.high),
      low: this.parseNumber(candle.low),
      close: this.parseNumber(candle.close),
      volume: this.parseNumber(candle.volume),
      closeTime: new Date(candle.startTime).getTime() + this.getIntervalDuration(ftxInterval),
      quoteVolume: this.parseNumber(candle.volume) * this.parseNumber(candle.close)
    }))
  }

  // Account Methods
  async getAccount(): Promise<Balance[]> {
    const response = await this.makeSignedRequest({
      method: 'GET',
      url: '/wallet/balances'
    })

    const balances: Balance[] = []
    for (const balance of response.result) {
      const total = this.parseNumber(balance.total)
      if (total > 0) {
        balances.push({
          asset: balance.coin,
          free: this.parseNumber(balance.free),
          locked: this.parseNumber(balance.used),
          total
        })
      }
    }

    return balances
  }

  async getAssetBalance(asset: string): Promise<Balance> {
    const balances = await this.getAccount()
    const balance = balances.find(b => b.asset === asset.toUpperCase())
    
    if (!balance) {
      throw new Error(`Asset ${asset} not found in account`)
    }
    
    return balance
  }

  // Order Methods
  async createOrder(order: CreateOrderRequest): Promise<CreateOrderResponse> {
    this.validateOrderRequest(order)
    const formattedSymbol = this.formatSymbol(order.symbol)
    
    const orderData: any = {
      market: formattedSymbol,
      side: order.side.toLowerCase(),
      type: this.mapOrderType(order.type),
      size: order.amount.toString()
    }

    if (order.price) {
      orderData.price = order.price.toString()
    }

    if (order.clientOrderId) {
      orderData.clientId = order.clientOrderId
    }

    if (order.stopPrice) {
      orderData.triggerPrice = order.stopPrice.toString()
    }

    if (order.timeInForce) {
      orderData.timeInForce = order.timeInForce
    }

    if (order.postOnly) {
      orderData.postOnly = order.postOnly
    }

    if (order.reduceOnly) {
      orderData.reduceOnly = order.reduceOnly
    }

    const response = await this.makeSignedRequest({
      method: 'POST',
      url: '/orders',
      data: orderData
    })

    return {
      orderId: response.result.id,
      clientOrderId: response.result.clientId,
      symbol: response.result.market,
      status: this.mapOrderStatus(response.result.status),
      side: response.result.side as OrderSide,
      type: this.mapOrderType(response.result.type),
      amount: this.parseNumber(response.result.size),
      filledAmount: this.parseNumber(response.result.filledSize),
      price: response.result.price ? this.parseNumber(response.result.price) : undefined,
      stopPrice: response.result.triggerPrice ? this.parseNumber(response.result.triggerPrice) : undefined,
      timestamp: Date.now()
    }
  }

  async getOrder(orderId: string, symbol?: string): Promise<Order> {
    const response = await this.makeSignedRequest({
      method: 'GET',
      url: `/orders/${orderId}`
    })

    return this.parseOrder(response.result)
  }

  async getOrders(symbol?: string, limit?: number): Promise<Order[]> {
    const params: any = {}
    
    if (symbol) {
      params.market = this.formatSymbol(symbol)
    }
    
    if (limit) {
      params.limit = limit
    }

    const response = await this.makeSignedRequest({
      method: 'GET',
      url: '/orders',
      params
    })

    return response.result.map((order: any) => this.parseOrder(order))
  }

  async getOpenOrders(symbol?: string): Promise<Order[]> {
    const params: any = {}
    
    if (symbol) {
      params.market = this.formatSymbol(symbol)
    }

    const response = await this.makeSignedRequest({
      method: 'GET',
      url: '/orders',
      params
    })

    return response.result.map((order: any) => this.parseOrder(order))
  }

  async cancelOrder(orderId: string, symbol?: string): Promise<Order> {
    const response = await this.makeSignedRequest({
      method: 'DELETE',
      url: `/orders/${orderId}`
    })

    return this.parseOrder(response.result)
  }

  async cancelAllOrders(symbol?: string): Promise<Order[]> {
    const params: any = {}
    
    if (symbol) {
      params.market = this.formatSymbol(symbol)
    }

    const response = await this.makeSignedRequest({
      method: 'DELETE',
      url: '/orders',
      params
    })

    return response.result.map((order: any) => this.parseOrder(order))
  }

  // Trade Methods
  async getTrades(symbol?: string, limit?: number): Promise<Trade[]> {
    const formattedSymbol = symbol ? this.formatSymbol(symbol) : 'BTC/USD'
    const response = await this.makeRequest({
      method: 'GET',
      url: `/markets/${formattedSymbol}/trades`,
      params: { 
        limit: Math.min(limit || 100, 1000) // FTX max limit is 1000
      }
    })

    return response.result.map((trade: any) => this.parseTrade(trade))
  }

  async getMyTrades(symbol?: string, limit?: number): Promise<Trade[]> {
    const params: any = {}
    
    if (symbol) {
      params.market = this.formatSymbol(symbol)
    }
    
    if (limit) {
      params.limit = limit
    }

    const response = await this.makeSignedRequest({
      method: 'GET',
      url: '/fills',
      params
    })

    return response.result.map((trade: any) => this.parseTrade(trade))
  }

  // WebSocket Methods
  async subscribeTicker(symbol: string, callback: (ticker: Ticker) => void): Promise<void> {
    this.validateSymbol(symbol)
    const formattedSymbol = this.formatSymbol(symbol)
    const subscriptionKey = `${formattedSymbol}-ticker`
    
    // Initialize subscription array if not exists
    if (!this.subscriptions.has(subscriptionKey)) {
      this.subscriptions.set(subscriptionKey, [])
    }
    
    // Add subscription
    this.subscriptions.get(subscriptionKey)!.push({
      symbol: formattedSymbol,
      channel: 'ticker',
      callback
    })
    
    // Subscribe to WebSocket channel
    this.subscribeToChannel(formattedSymbol, 'ticker')
    
    console.log(`Subscribed to ticker for ${formattedSymbol}`)
  }

  async subscribeOrderBook(symbol: string, callback: (orderBook: OrderBook) => void): Promise<void> {
    this.validateSymbol(symbol)
    const formattedSymbol = this.formatSymbol(symbol)
    const subscriptionKey = `${formattedSymbol}-orderbook`
    
    // Initialize subscription array if not exists
    if (!this.subscriptions.has(subscriptionKey)) {
      this.subscriptions.set(subscriptionKey, [])
    }
    
    // Add subscription
    this.subscriptions.get(subscriptionKey)!.push({
      symbol: formattedSymbol,
      channel: 'orderbook',
      callback
    })
    
    // Subscribe to WebSocket channel
    this.subscribeToChannel(formattedSymbol, 'orderbook')
    
    console.log(`Subscribed to order book for ${formattedSymbol}`)
  }

  async subscribeTrades(symbol: string, callback: (trades: Trade[]) => void): Promise<void> {
    this.validateSymbol(symbol)
    const formattedSymbol = this.formatSymbol(symbol)
    const subscriptionKey = `${formattedSymbol}-trades`
    
    // Initialize subscription array if not exists
    if (!this.subscriptions.has(subscriptionKey)) {
      this.subscriptions.set(subscriptionKey, [])
    }
    
    // Add subscription
    this.subscriptions.get(subscriptionKey)!.push({
      symbol: formattedSymbol,
      channel: 'trades',
      callback
    })
    
    // Subscribe to WebSocket channel
    this.subscribeToChannel(formattedSymbol, 'trades')
    
    console.log(`Subscribed to trades for ${formattedSymbol}`)
  }

  async subscribeUserData(callback: (data: any) => void): Promise<void> {
    // Subscribe to fills and orders
    const channels = ['fills', 'orders']
    
    for (const channel of channels) {
      const subscriptionKey = `userdata-${channel}`
      
      // Initialize subscription array if not exists
      if (!this.subscriptions.has(subscriptionKey)) {
        this.subscriptions.set(subscriptionKey, [])
      }
      
      // Add subscription
      this.subscriptions.get(subscriptionKey)!.push({
        symbol: 'userdata',
        channel,
        callback
      })
      
      // Subscribe to channel (FTX doesn't require market for user data)
      this.subscribeToChannel('', channel)
    }
    
    console.log('Subscribed to user data')
  }

  // Utility Methods
  async testConnection(): Promise<boolean> {
    try {
      await this.getServerTime()
      return true
    } catch (error) {
      return false
    }
  }

  async getServerTime(): Promise<number> {
    const response = await this.makeRequest({
      method: 'GET',
      url: '/time'
    })
    return response.result * 1000 // Convert to milliseconds
  }

  // Authentication and Request Signing
  protected async signRequest(config: AxiosRequestConfig): Promise<AxiosRequestConfig> {
    const credentials = this.credentials as FTXCredentials
    const timestamp = Date.now()
    
    // Create message to sign
    const method = config.method?.toUpperCase() || 'GET'
    const path = config.url?.replace(this.config.baseUrl, '') || '/'
    const queryString = new URLSearchParams(config.params || {}).toString()
    const body = config.data ? JSON.stringify(config.data) : ''
    
    const message = `${timestamp}${method}${path}${queryString ? '?' + queryString : ''}${body}`
    
    // Create signature
    const signature = crypto
      .createHmac('sha256', credentials.secret)
      .update(message)
      .digest('hex')

    // Add headers
    config.headers = config.headers || {}
    config.headers['FTX-KEY'] = credentials.apiKey
    config.headers['FTX-SIGN'] = signature
    config.headers['FTX-TS'] = timestamp.toString()
    config.headers['Content-Type'] = 'application/json'

    return config
  }

  // Helper Methods
  private getIntervalDuration(interval: string): number {
    const intervalMap: Record<string, number> = {
      '15': 15 * 1000, // 15 seconds
      '60': 60 * 1000, // 1 minute
      '300': 5 * 60 * 1000, // 5 minutes
      '900': 15 * 60 * 1000, // 15 minutes
      '3600': 60 * 60 * 1000, // 1 hour
      '14400': 4 * 60 * 60 * 1000, // 4 hours
      '86400': 24 * 60 * 60 * 1000 // 1 day
    }
    
    return intervalMap[interval] || 60 * 1000
  }

  // Parsing Methods
  private parseOrder(data: any): Order {
    return {
      id: data.id,
      clientOrderId: data.clientId,
      exchangeOrderId: data.id,
      symbol: data.market,
      status: this.mapOrderStatus(data.status),
      side: data.side as OrderSide,
      type: this.mapOrderType(data.type),
      amount: this.parseNumber(data.size),
      filledAmount: this.parseNumber(data.filledSize),
      price: data.price ? this.parseNumber(data.price) : undefined,
      stopPrice: data.triggerPrice ? this.parseNumber(data.triggerPrice) : undefined,
      fee: data.fee ? this.parseNumber(data.fee) : undefined,
      feeCurrency: data.feeCurrency,
      createdAt: new Date(data.createdAt),
      updatedAt: new Date(data.createdAt),
      executedAt: data.filledSize > 0 ? new Date(data.createdAt) : undefined
    }
  }

  private parseTrade(data: any): Trade {
    return {
      id: data.id,
      exchangeTradeId: data.id,
      symbol: data.market,
      side: data.side as OrderSide,
      amount: this.parseNumber(data.size),
      price: this.parseNumber(data.price),
      fee: data.fee ? this.parseNumber(data.fee) : undefined,
      feeCurrency: data.feeCurrency,
      createdAt: new Date(data.time)
    }
  }

  // Mapping Methods
  private mapOrderType(type: OrderType): string {
    const typeMap: Record<OrderType, string> = {
      [OrderType.MARKET]: 'market',
      [OrderType.LIMIT]: 'limit',
      [OrderType.STOP]: 'stop',
      [OrderType.STOP_LIMIT]: 'stop',
      [OrderType.TAKE_PROFIT]: 'takeProfit',
      [OrderType.TAKE_PROFIT_LIMIT]: 'takeProfit',
      [OrderType.TRAILING_STOP]: 'trailingStop'
    }
    return typeMap[type] || 'limit'
  }

  private mapOrderStatus(status: string): OrderStatus {
    const statusMap: Record<string, OrderStatus> = {
      'new': OrderStatus.OPEN,
      'open': OrderStatus.OPEN,
      'closed': OrderStatus.FILLED,
      'canceled': OrderStatus.CANCELLED,
      'triggered': OrderStatus.TRIGGERED
    }
    return statusMap[status] || OrderStatus.OPEN
  }

  private mapIntervalToFTXInterval(interval: string): string {
    const intervalMap: Record<string, string> = {
      '1m': '60',
      '5m': '300',
      '15m': '900',
      '1h': '3600',
      '4h': '14400',
      '1d': '86400'
    }
    
    const ftxInterval = intervalMap[interval]
    if (!ftxInterval) {
      throw new Error(`Invalid interval: ${interval}. Valid intervals: ${Object.keys(intervalMap).join(', ')}`)
    }
    
    return ftxInterval
  }

  protected formatSymbol(symbol: string): string {
    // FTX uses format like 'BTC/USD' or 'BTC-PERP'
    return symbol.toUpperCase()
  }
}