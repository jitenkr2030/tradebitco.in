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

export interface BybitCredentials extends ExchangeCredentials {
  apiKey: string
  secret: string
}

export interface BybitConfig extends ExchangeConfig {
  baseUrl: string
  testnet: boolean
  websocketUrl: string
  websocketPrivateUrl: string
}

interface WebSocketSubscription {
  symbol: string
  channel: string
  callback: (data: any) => void
}

interface BybitWebSocketMessage {
  topic?: string
  event?: string
  data?: any
  [key: string]: any
}

export class BybitAdapter extends BaseExchangeAdapter {
  exchangeName = 'Bybit'
  config: BybitConfig = {
    baseUrl: 'https://api.bybit.com',
    testnet: false,
    websocketUrl: 'wss://stream.bybit.com/realtime_public',
    websocketPrivateUrl: 'wss://stream.bybit.com/realtime_private',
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
  private privateWs: WebSocket | null = null
  private subscriptions: Map<string, WebSocketSubscription[]> = new Map()
  private reconnectAttempts: number = 0
  private maxReconnectAttempts: number = 5
  private reconnectInterval: number = 5000
  private isConnected: boolean = false
  private isPrivateConnected: boolean = false
  private messageQueue: any[] = []
  private privateMessageQueue: any[] = []
  private authExpiresAt: number = 0

  constructor(credentials: BybitCredentials) {
    super(credentials)
    if (credentials.testnet) {
      this.config.baseUrl = 'https://api-testnet.bybit.com'
      this.config.websocketUrl = 'wss://stream-testnet.bybit.com/realtime_public'
      this.config.websocketPrivateUrl = 'wss://stream-testnet.bybit.com/realtime_private'
      this.config.testnet = true
    }
  }

  async initialize(): Promise<void> {
    try {
      // Test connection by getting server time
      const serverTime = await this.getServerTime()
      console.log('Bybit adapter initialized successfully')
      
      // Initialize WebSocket connections
      await this.initializeWebSocket()
      await this.initializePrivateWebSocket()
    } catch (error) {
      throw new Error(`Failed to initialize Bybit adapter: ${error.message}`)
    }
  }

  async close(): Promise<void> {
    console.log('Bybit adapter closed')
    
    // Close WebSocket connections
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
    
    if (this.privateWs) {
      this.privateWs.close()
      this.privateWs = null
    }
    
    // Clear subscriptions
    this.subscriptions.clear()
    this.isConnected = false
    this.isPrivateConnected = false
  }

  private async initializeWebSocket(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(this.config.websocketUrl)
        
        this.ws.on('open', () => {
          console.log('Bybit WebSocket connected')
          this.isConnected = true
          this.reconnectAttempts = 0
          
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
          console.error('Bybit WebSocket error:', error)
          if (!this.isConnected) {
            reject(error)
          }
        })

        this.ws.on('close', () => {
          console.log('Bybit WebSocket disconnected')
          this.isConnected = false
          this.handleReconnect()
        })

      } catch (error) {
        reject(error)
      }
    })
  }

  private async initializePrivateWebSocket(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.privateWs = new WebSocket(this.config.websocketPrivateUrl)
        
        this.privateWs.on('open', () => {
          console.log('Bybit Private WebSocket connected')
          this.isPrivateConnected = true
          
          // Authenticate
          this.authenticate()
          
          resolve()
        })

        this.privateWs.on('message', (data: WebSocket.Data) => {
          try {
            const message = JSON.parse(data.toString())
            this.handlePrivateWebSocketMessage(message)
          } catch (error) {
            console.error('Error parsing private WebSocket message:', error)
          }
        })

        this.privateWs.on('error', (error) => {
          console.error('Bybit Private WebSocket error:', error)
          if (!this.isPrivateConnected) {
            reject(error)
          }
        })

        this.privateWs.on('close', () => {
          console.log('Bybit Private WebSocket disconnected')
          this.isPrivateConnected = false
        })

      } catch (error) {
        reject(error)
      }
    })
  }

  private authenticate(): void {
    const credentials = this.credentials as BybitCredentials
    const expires = Date.now() + 10000 // 10 seconds expiration
    this.authExpiresAt = expires
    
    const signature = crypto
      .createHmac('sha256', credentials.secret)
      .update(`GET/realtime${expires}`)
      .digest('hex')
    
    const authMessage = {
      op: 'auth',
      args: [credentials.apiKey, expires, signature]
    }
    
    this.sendPrivateWebSocketMessage(authMessage)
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

  private handleWebSocketMessage(message: BybitWebSocketMessage): void {
    if (message.event === 'subscribe') {
      console.log('Subscription confirmed:', message)
    } else if (message.event === 'unsubscribe') {
      console.log('Unsubscription confirmed:', message)
    } else if (message.topic) {
      // This is a data message for a specific topic
      this.handleTopicMessage(message)
    }
  }

  private handlePrivateWebSocketMessage(message: BybitWebSocketMessage): void {
    if (message.event === 'auth') {
      console.log('Authentication status:', message)
      if (message.success === true) {
        console.log('Successfully authenticated with Bybit')
        // Subscribe to user data channels
        this.subscribeToUserDataChannels()
      }
    } else if (message.topic) {
      // User data messages
      this.handleUserDataMessage(message)
    }
  }

  private handleTopicMessage(message: BybitWebSocketMessage): void {
    const topic = message.topic
    if (!topic) return
    
    // Extract symbol and channel from topic
    const topicParts = topic.split('.')
    const channel = topicParts[0]
    const symbol = topicParts[1]
    
    if (!symbol) return
    
    const subscriptionKey = `${symbol}-${channel}`
    const subscriptions = this.subscriptions.get(subscriptionKey) || []
    
    if (subscriptions.length > 0) {
      if (channel === 'trade') {
        this.handleTradesMessage(message, subscriptions)
      } else if (channel === 'orderBookL2_25') {
        this.handleOrderBookMessage(message, subscriptions)
      } else if (channel === 'instrument_info') {
        this.handleTickerMessage(message, subscriptions)
      }
    }
  }

  private handleTickerMessage(message: BybitWebSocketMessage, subscriptions: WebSocketSubscription[]): void {
    const data = message.data
    if (!data) return
    
    const ticker: Ticker = {
      symbol: data.symbol,
      price: this.parseNumber(data.last_price),
      bid: this.parseNumber(data.bid_price),
      ask: this.parseNumber(data.ask_price),
      high: this.parseNumber(data.high_24h),
      low: this.parseNumber(data.low_24h),
      volume: this.parseNumber(data.volume_24h),
      quoteVolume: this.parseNumber(data.turnover_24h),
      open: this.parseNumber(data.open_24h),
      timestamp: Date.now(),
      count: parseInt(data.count_24h) || 0
    }

    subscriptions.forEach(sub => sub.callback(ticker))
  }

  private handleOrderBookMessage(message: BybitWebSocketMessage, subscriptions: WebSocketSubscription[]): void {
    const data = message.data
    if (!data) return
    
    // For order book updates, fetch the full order book
    const symbol = data.symbol
    this.getOrderBook(symbol).then(orderBook => {
      subscriptions.forEach(sub => sub.callback(orderBook))
    }).catch(error => {
      console.error('Error fetching order book:', error)
    })
  }

  private handleTradesMessage(message: BybitWebSocketMessage, subscriptions: WebSocketSubscription[]): void {
    const data = message.data
    if (!data || !Array.isArray(data)) return
    
    const trades: Trade[] = data.map((trade: any) => ({
      id: trade.trade_id,
      exchangeTradeId: trade.trade_id,
      symbol: trade.symbol,
      side: trade.side as OrderSide,
      amount: this.parseNumber(trade.qty),
      price: this.parseNumber(trade.price),
      createdAt: new Date(trade.trade_time_ms)
    }))

    subscriptions.forEach(sub => sub.callback(trades))
  }

  private handleUserDataMessage(message: BybitWebSocketMessage): void {
    const topic = message.topic
    if (!topic) return
    
    const subscriptionKey = `userdata-${topic}`
    const subscriptions = this.subscriptions.get(subscriptionKey) || []
    
    subscriptions.forEach(sub => sub.callback(message))
  }

  private processMessageQueue(): void {
    while (this.messageQueue.length > 0) {
      const message = this.messageQueue.shift()
      if (this.ws && this.isConnected) {
        this.ws.send(JSON.stringify(message))
      }
    }
  }

  private processPrivateMessageQueue(): void {
    while (this.privateMessageQueue.length > 0) {
      const message = this.privateMessageQueue.shift()
      if (this.privateWs && this.isPrivateConnected) {
        this.privateWs.send(JSON.stringify(message))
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

  private sendPrivateWebSocketMessage(message: any): void {
    if (this.privateWs && this.isPrivateConnected) {
      this.privateWs.send(JSON.stringify(message))
    } else {
      this.privateMessageQueue.push(message)
    }
  }

  private resubscribeAll(): void {
    for (const [subscriptionKey, subscriptions] of this.subscriptions.entries()) {
      if (subscriptionKey.startsWith('userdata-')) {
        // User data subscriptions are handled differently
        continue
      }
      
      subscriptions.forEach(sub => {
        this.subscribeToChannel(sub.symbol, sub.channel)
      })
    }
  }

  private subscribeToChannel(symbol: string, channel: string): void {
    const topic = `${channel}.${symbol}`
    const subscribeMessage = {
      op: 'subscribe',
      args: [topic]
    }
    
    this.sendWebSocketMessage(subscribeMessage)
  }

  private subscribeToUserDataChannels(): void {
    // Subscribe to order and position updates
    const orderTopic = 'order'
    const positionTopic = 'position'
    const executionTopic = 'execution'
    
    const orderMessage = {
      op: 'subscribe',
      args: [orderTopic]
    }
    
    const positionMessage = {
      op: 'subscribe',
      args: [positionTopic]
    }
    
    const executionMessage = {
      op: 'subscribe',
      args: [executionTopic]
    }
    
    this.sendPrivateWebSocketMessage(orderMessage)
    this.sendPrivateWebSocketMessage(positionMessage)
    this.sendPrivateWebSocketMessage(executionMessage)
  }

  private unsubscribeFromChannel(symbol: string, channel: string): void {
    const topic = `${channel}.${symbol}`
    const unsubscribeMessage = {
      op: 'unsubscribe',
      args: [topic]
    }
    
    this.sendWebSocketMessage(unsubscribeMessage)
  }

  // Market Data Methods
  async getTicker(symbol: string): Promise<Ticker> {
    this.validateSymbol(symbol)
    const formattedSymbol = this.formatSymbol(symbol)
    
    const response = await this.makeRequest({
      method: 'GET',
      url: '/v2/public/tickers',
      params: { symbol: formattedSymbol }
    })

    const tickerData = response.result.find((t: any) => t.symbol === formattedSymbol)
    if (!tickerData) {
      throw new Error(`Ticker not found for ${formattedSymbol}`)
    }

    return {
      symbol: tickerData.symbol,
      price: this.parseNumber(tickerData.last_price),
      bid: this.parseNumber(tickerData.bid_price),
      ask: this.parseNumber(tickerData.ask_price),
      high: this.parseNumber(tickerData.high_24h),
      low: this.parseNumber(tickerData.low_24h),
      volume: this.parseNumber(tickerData.volume_24h),
      quoteVolume: this.parseNumber(tickerData.turnover_24h),
      open: this.parseNumber(tickerData.open_24h),
      timestamp: Date.now(),
      count: parseInt(tickerData.count_24h) || 0
    }
  }

  async getTickers(): Promise<Ticker[]> {
    const response = await this.makeRequest({
      method: 'GET',
      url: '/v2/public/tickers'
    })

    return response.result.map((tickerData: any) => ({
      symbol: tickerData.symbol,
      price: this.parseNumber(tickerData.last_price),
      bid: this.parseNumber(tickerData.bid_price),
      ask: this.parseNumber(tickerData.ask_price),
      high: this.parseNumber(tickerData.high_24h),
      low: this.parseNumber(tickerData.low_24h),
      volume: this.parseNumber(tickerData.volume_24h),
      quoteVolume: this.parseNumber(tickerData.turnover_24h),
      open: this.parseNumber(tickerData.open_24h),
      timestamp: Date.now(),
      count: parseInt(tickerData.count_24h) || 0
    }))
  }

  async getOrderBook(symbol: string, limit: number = 100): Promise<OrderBook> {
    this.validateSymbol(symbol)
    const formattedSymbol = this.formatSymbol(symbol)
    
    const response = await this.makeRequest({
      method: 'GET',
      url: '/v2/public/orderBook/L2',
      params: { 
        symbol: formattedSymbol,
        limit: Math.min(limit, 500) // Bybit max limit is 500
      }
    })

    const bids = response.result
      .filter((item: any) => item.side === 'Buy')
      .slice(0, limit)
      .map((item: any) => ({
        price: this.parseNumber(item.price),
        quantity: this.parseNumber(item.size)
      }))

    const asks = response.result
      .filter((item: any) => item.side === 'Sell')
      .slice(0, limit)
      .map((item: any) => ({
        price: this.parseNumber(item.price),
        quantity: this.parseNumber(item.size)
      }))

    return {
      symbol: formattedSymbol,
      bids,
      asks,
      timestamp: Date.now()
    }
  }

  async getCandlesticks(symbol: string, interval: string, limit: number = 200): Promise<Candlestick[]> {
    this.validateSymbol(symbol)
    const formattedSymbol = this.formatSymbol(symbol)
    
    const bybitInterval = this.mapIntervalToBybitInterval(interval)
    const response = await this.makeRequest({
      method: 'GET',
      url: '/v2/public/kline/list',
      params: {
        symbol: formattedSymbol,
        interval: bybitInterval,
        limit: Math.min(limit, 200) // Bybit max limit is 200
      }
    })

    return response.result.map((candle: any) => ({
      timestamp: parseInt(candle.open_time) * 1000,
      open: this.parseNumber(candle.open),
      high: this.parseNumber(candle.high),
      low: this.parseNumber(candle.low),
      close: this.parseNumber(candle.close),
      volume: this.parseNumber(candle.volume),
      closeTime: parseInt(candle.open_time) * 1000 + this.getIntervalDuration(bybitInterval),
      quoteVolume: this.parseNumber(candle.turnover),
      trades: parseInt(candle.count) || 0
    }))
  }

  // Account Methods
  async getAccount(): Promise<Balance[]> {
    const response = await this.makeSignedRequest({
      method: 'GET',
      url: '/v2/private/wallet/balance'
    })

    const balances: Balance[] = []
    for (const [coin, balanceData] of Object.entries(response.result)) {
      const balance = balanceData as any
      const total = this.parseNumber(balance.wallet_balance)
      if (total > 0) {
        balances.push({
          asset: coin,
          free: this.parseNumber(balance.available_balance),
          locked: total - this.parseNumber(balance.available_balance),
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
      symbol: formattedSymbol,
      side: order.side,
      order_type: this.mapOrderType(order.type),
      qty: order.amount.toString(),
      time_in_force: order.timeInForce || 'GoodTillCancel'
    }

    if (order.price) {
      orderData.price = order.price.toString()
    }

    if (order.clientOrderId) {
      orderData.client_order_id = order.clientOrderId
    }

    if (order.stopPrice) {
      orderData.stop_px = order.stopPrice.toString()
    }

    if (order.reduceOnly) {
      orderData.reduce_only = order.reduceOnly
    }

    const response = await this.makeSignedRequest({
      method: 'POST',
      url: '/v2/private/order/create',
      data: orderData
    })

    return {
      orderId: response.result.order_id,
      clientOrderId: response.result.client_order_id,
      symbol: response.result.symbol,
      status: this.mapOrderStatus(response.result.order_status),
      side: response.result.side as OrderSide,
      type: response.result.order_type as OrderType,
      amount: this.parseNumber(response.result.qty),
      filledAmount: this.parseNumber(response.result.cum_exec_qty),
      price: response.result.price ? this.parseNumber(response.result.price) : undefined,
      stopPrice: response.result.stop_px ? this.parseNumber(response.result.stop_px) : undefined,
      timestamp: Date.now()
    }
  }

  async getOrder(orderId: string, symbol?: string): Promise<Order> {
    const params: any = { order_id: orderId }
    
    const response = await this.makeSignedRequest({
      method: 'GET',
      url: '/v2/private/order',
      params
    })

    return this.parseOrder(response.result)
  }

  async getOrders(symbol?: string, limit?: number): Promise<Order[]> {
    const params: any = {}
    
    if (symbol) {
      params.symbol = this.formatSymbol(symbol)
    }
    
    if (limit) {
      params.limit = limit
    }

    const response = await this.makeSignedRequest({
      method: 'GET',
      url: '/v2/private/order/list',
      params
    })

    return response.result.map((order: any) => this.parseOrder(order))
  }

  async getOpenOrders(symbol?: string): Promise<Order[]> {
    const params: any = { order_status: 'New' }
    
    if (symbol) {
      params.symbol = this.formatSymbol(symbol)
    }

    const response = await this.makeSignedRequest({
      method: 'GET',
      url: '/v2/private/order/list',
      params
    })

    return response.result.map((order: any) => this.parseOrder(order))
  }

  async cancelOrder(orderId: string, symbol?: string): Promise<Order> {
    const response = await this.makeSignedRequest({
      method: 'POST',
      url: '/v2/private/order/cancel',
      data: { order_id: orderId }
    })

    return this.parseOrder(response.result)
  }

  async cancelAllOrders(symbol?: string): Promise<Order[]> {
    const data: any = {}
    
    if (symbol) {
      data.symbol = this.formatSymbol(symbol)
    }

    const response = await this.makeSignedRequest({
      method: 'POST',
      url: '/v2/private/order/cancelAll',
      data
    })

    return response.result.map((order: any) => this.parseOrder(order))
  }

  // Trade Methods
  async getTrades(symbol?: string, limit?: number): Promise<Trade[]> {
    const formattedSymbol = symbol ? this.formatSymbol(symbol) : 'BTCUSD'
    const response = await this.makeRequest({
      method: 'GET',
      url: '/v2/public/trading-records',
      params: { 
        symbol: formattedSymbol,
        limit: Math.min(limit || 50, 1000) // Bybit max limit is 1000
      }
    })

    return response.result.map((trade: any) => this.parseTrade(trade))
  }

  async getMyTrades(symbol?: string, limit?: number): Promise<Trade[]> {
    const params: any = {}
    
    if (symbol) {
      params.symbol = this.formatSymbol(symbol)
    }
    
    if (limit) {
      params.limit = limit
    }

    const response = await this.makeSignedRequest({
      method: 'GET',
      url: '/v2/private/execution/list',
      params
    })

    return response.result.trade_list.map((trade: any) => this.parseTrade(trade))
  }

  // WebSocket Methods
  async subscribeTicker(symbol: string, callback: (ticker: Ticker) => void): Promise<void> {
    this.validateSymbol(symbol)
    const formattedSymbol = this.formatSymbol(symbol)
    const subscriptionKey = `${formattedSymbol}-instrument_info`
    
    // Initialize subscription array if not exists
    if (!this.subscriptions.has(subscriptionKey)) {
      this.subscriptions.set(subscriptionKey, [])
    }
    
    // Add subscription
    this.subscriptions.get(subscriptionKey)!.push({
      symbol: formattedSymbol,
      channel: 'instrument_info',
      callback
    })
    
    // Subscribe to WebSocket channel
    this.subscribeToChannel(formattedSymbol, 'instrument_info')
    
    console.log(`Subscribed to ticker for ${formattedSymbol}`)
  }

  async subscribeOrderBook(symbol: string, callback: (orderBook: OrderBook) => void): Promise<void> {
    this.validateSymbol(symbol)
    const formattedSymbol = this.formatSymbol(symbol)
    const subscriptionKey = `${formattedSymbol}-orderBookL2_25`
    
    // Initialize subscription array if not exists
    if (!this.subscriptions.has(subscriptionKey)) {
      this.subscriptions.set(subscriptionKey, [])
    }
    
    // Add subscription
    this.subscriptions.get(subscriptionKey)!.push({
      symbol: formattedSymbol,
      channel: 'orderBookL2_25',
      callback
    })
    
    // Subscribe to WebSocket channel
    this.subscribeToChannel(formattedSymbol, 'orderBookL2_25')
    
    console.log(`Subscribed to order book for ${formattedSymbol}`)
  }

  async subscribeTrades(symbol: string, callback: (trades: Trade[]) => void): Promise<void> {
    this.validateSymbol(symbol)
    const formattedSymbol = this.formatSymbol(symbol)
    const subscriptionKey = `${formattedSymbol}-trade`
    
    // Initialize subscription array if not exists
    if (!this.subscriptions.has(subscriptionKey)) {
      this.subscriptions.set(subscriptionKey, [])
    }
    
    // Add subscription
    this.subscriptions.get(subscriptionKey)!.push({
      symbol: formattedSymbol,
      channel: 'trade',
      callback
    })
    
    // Subscribe to WebSocket channel
    this.subscribeToChannel(formattedSymbol, 'trade')
    
    console.log(`Subscribed to trades for ${formattedSymbol}`)
  }

  async subscribeUserData(callback: (data: any) => void): Promise<void> {
    // Subscribe to all user data channels
    const channels = ['order', 'position', 'execution']
    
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
      url: '/v2/public/time'
    })
    return response.time_now * 1000 // Convert to milliseconds
  }

  // Authentication and Request Signing
  protected async signRequest(config: AxiosRequestConfig): Promise<AxiosRequestConfig> {
    const credentials = this.credentials as BybitCredentials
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
    config.headers['X-BAPI-API-KEY'] = credentials.apiKey
    config.headers['X-BAPI-SIGN'] = signature
    config.headers['X-BAPI-TIMESTAMP'] = timestamp.toString()
    config.headers['Content-Type'] = 'application/json'

    return config
  }

  // Helper Methods
  private getIntervalDuration(interval: string): number {
    const intervalMap: Record<string, number> = {
      '1': 60 * 1000, // 1 minute
      '3': 3 * 60 * 1000, // 3 minutes
      '5': 5 * 60 * 1000, // 5 minutes
      '15': 15 * 60 * 1000, // 15 minutes
      '30': 30 * 60 * 1000, // 30 minutes
      '60': 60 * 60 * 1000, // 1 hour
      '120': 2 * 60 * 60 * 1000, // 2 hours
      '240': 4 * 60 * 60 * 1000, // 4 hours
      '360': 6 * 60 * 60 * 1000, // 6 hours
      '720': 12 * 60 * 60 * 1000, // 12 hours
      'D': 24 * 60 * 60 * 1000, // 1 day
      'W': 7 * 24 * 60 * 60 * 1000, // 1 week
      'M': 30 * 24 * 60 * 60 * 1000 // 1 month
    }
    
    return intervalMap[interval] || 60 * 1000
  }

  // Parsing Methods
  private parseOrder(data: any): Order {
    return {
      id: data.order_id,
      clientOrderId: data.client_order_id,
      exchangeOrderId: data.order_id,
      symbol: data.symbol,
      status: this.mapOrderStatus(data.order_status),
      side: data.side as OrderSide,
      type: data.order_type as OrderType,
      amount: this.parseNumber(data.qty),
      filledAmount: this.parseNumber(data.cum_exec_qty),
      price: data.price ? this.parseNumber(data.price) : undefined,
      stopPrice: data.stop_px ? this.parseNumber(data.stop_px) : undefined,
      fee: data.cum_exec_fee ? this.parseNumber(data.cum_exec_fee) : undefined,
      feeCurrency: data.fee_currency,
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at),
      executedAt: data.last_exec_time ? new Date(data.last_exec_time) : undefined
    }
  }

  private parseTrade(data: any): Trade {
    return {
      id: data.exec_id,
      exchangeTradeId: data.exec_id,
      symbol: data.symbol,
      side: data.side as OrderSide,
      amount: this.parseNumber(data.exec_qty),
      price: this.parseNumber(data.exec_price),
      fee: data.exec_fee ? this.parseNumber(data.exec_fee) : undefined,
      feeCurrency: data.fee_currency,
      createdAt: new Date(data.exec_time)
    }
  }

  // Mapping Methods
  private mapOrderType(type: OrderType): string {
    const typeMap: Record<OrderType, string> = {
      [OrderType.MARKET]: 'Market',
      [OrderType.LIMIT]: 'Limit',
      [OrderType.STOP]: 'Stop',
      [OrderType.STOP_LIMIT]: 'StopLimit',
      [OrderType.TAKE_PROFIT]: 'Limit',
      [OrderType.TAKE_PROFIT_LIMIT]: 'Limit',
      [OrderType.TRAILING_STOP]: 'Stop'
    }
    return typeMap[type] || 'Limit'
  }

  private mapOrderStatus(status: string): OrderStatus {
    const statusMap: Record<string, OrderStatus> = {
      'Created': OrderStatus.PENDING,
      'New': OrderStatus.OPEN,
      'PartiallyFilled': OrderStatus.PARTIALLY_FILLED,
      'Filled': OrderStatus.FILLED,
      'Cancelled': OrderStatus.CANCELLED,
      'Rejected': OrderStatus.REJECTED,
      'PendingCancel': OrderStatus.PENDING_CANCEL
    }
    return statusMap[status] || OrderStatus.OPEN
  }

  private mapIntervalToBybitInterval(interval: string): string {
    const intervalMap: Record<string, string> = {
      '1m': '1',
      '3m': '3',
      '5m': '5',
      '15m': '15',
      '30m': '30',
      '1h': '60',
      '2h': '120',
      '4h': '240',
      '6h': '360',
      '12h': '720',
      '1d': 'D',
      '1w': 'W',
      '1M': 'M'
    }
    
    const bybitInterval = intervalMap[interval]
    if (!bybitInterval) {
      throw new Error(`Invalid interval: ${interval}. Valid intervals: ${Object.keys(intervalMap).join(', ')}`)
    }
    
    return bybitInterval
  }

  protected formatSymbol(symbol: string): string {
    // Bybit uses format like 'BTCUSD'
    return symbol.toUpperCase().replace('/', '').replace('-', '')
  }
}