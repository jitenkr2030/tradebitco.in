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

export interface HuobiCredentials extends ExchangeCredentials {
  apiKey: string
  secret: string
}

export interface HuobiConfig extends ExchangeConfig {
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

interface HuobiWebSocketMessage {
  ch?: string
  event?: string
  data?: any
  [key: string]: any
}

export class HuobiAdapter extends BaseExchangeAdapter {
  exchangeName = 'Huobi'
  config: HuobiConfig = {
    baseUrl: 'https://api.huobi.pro',
    testnet: false,
    websocketUrl: 'wss://api.huobi.pro/ws',
    websocketPrivateUrl: 'wss://api.huobi.pro/ws/v2',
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

  constructor(credentials: HuobiCredentials) {
    super(credentials)
    if (credentials.testnet) {
      this.config.baseUrl = 'https://api.huobi.com'
      this.config.websocketUrl = 'wss://api.huobi.com/ws'
      this.config.websocketPrivateUrl = 'wss://api.huobi.com/ws/v2'
      this.config.testnet = true
    }
  }

  async initialize(): Promise<void> {
    try {
      // Test connection by getting server time
      const serverTime = await this.getServerTime()
      console.log('Huobi adapter initialized successfully')
      
      // Initialize WebSocket connections
      await this.initializeWebSocket()
      await this.initializePrivateWebSocket()
    } catch (error) {
      throw new Error(`Failed to initialize Huobi adapter: ${error.message}`)
    }
  }

  async close(): Promise<void> {
    console.log('Huobi adapter closed')
    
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
          console.log('Huobi WebSocket connected')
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
            // Huobi uses gzip compression, need to decompress
            const message = JSON.parse(data.toString())
            this.handleWebSocketMessage(message)
          } catch (error) {
            console.error('Error parsing WebSocket message:', error)
          }
        })

        this.ws.on('error', (error) => {
          console.error('Huobi WebSocket error:', error)
          if (!this.isConnected) {
            reject(error)
          }
        })

        this.ws.on('close', () => {
          console.log('Huobi WebSocket disconnected')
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
          console.log('Huobi Private WebSocket connected')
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
          console.error('Huobi Private WebSocket error:', error)
          if (!this.isPrivateConnected) {
            reject(error)
          }
        })

        this.privateWs.on('close', () => {
          console.log('Huobi Private WebSocket disconnected')
          this.isPrivateConnected = false
        })

      } catch (error) {
        reject(error)
      }
    })
  }

  private authenticate(): void {
    const credentials = this.credentials as HuobiCredentials
    const timestamp = Date.now()
    this.authExpiresAt = timestamp + 10000 // 10 seconds expiration
    
    const signature = crypto
      .createHmac('sha256', credentials.secret)
      .update(`GET${timestamp}/v2/auth`)
      .digest('hex')
    
    const authMessage = {
      op: 'auth',
      AccessKeyId: credentials.apiKey,
      SignatureMethod: 'HmacSHA256',
      SignatureVersion: '2',
      Timestamp: timestamp,
      Signature: signature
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

  private handleWebSocketMessage(message: HuobiWebSocketMessage): void {
    if (message.event === 'subbed') {
      console.log('Subscription confirmed:', message)
    } else if (message.event === 'unsubbed') {
      console.log('Unsubscription confirmed:', message)
    } else if (message.event === 'ping') {
      // Respond to ping
      this.sendWebSocketMessage({ pong: message.ping })
    } else if (message.ch) {
      // This is a data message for a specific channel
      this.handleChannelMessage(message)
    }
  }

  private handlePrivateWebSocketMessage(message: HuobiWebSocketMessage): void {
    if (message.event === 'auth') {
      console.log('Authentication status:', message)
      if (message.code === 200) {
        console.log('Successfully authenticated with Huobi')
        // Subscribe to user data channels
        this.subscribeToUserDataChannels()
      }
    } else if (message.event === 'ping') {
      // Respond to ping
      this.sendPrivateWebSocketMessage({ pong: message.ping })
    } else if (message.ch) {
      // User data messages
      this.handleUserDataMessage(message)
    }
  }

  private handleChannelMessage(message: HuobiWebSocketMessage): void {
    const channel = message.ch
    if (!channel) return
    
    // Extract symbol and channel type from channel
    const channelParts = channel.split('.')
    const channelType = channelParts[0]
    const symbol = channelParts[1]
    
    if (!symbol) return
    
    const subscriptionKey = `${symbol}-${channelType}`
    const subscriptions = this.subscriptions.get(subscriptionKey) || []
    
    if (subscriptions.length > 0) {
      if (channelType === 'market.detail') {
        this.handleTickerMessage(message, subscriptions)
      } else if (channelType === 'market.depth') {
        this.handleOrderBookMessage(message, subscriptions)
      } else if (channelType === 'market.trade') {
        this.handleTradesMessage(message, subscriptions)
      }
    }
  }

  private handleTickerMessage(message: HuobiWebSocketMessage, subscriptions: WebSocketSubscription[]): void {
    const data = message.data
    if (!data) return
    
    const ticker: Ticker = {
      symbol: data.symbol,
      price: this.parseNumber(data.close),
      bid: this.parseNumber(data.bid),
      ask: this.parseNumber(data.ask),
      high: this.parseNumber(data.high),
      low: this.parseNumber(data.low),
      volume: this.parseNumber(data.vol),
      quoteVolume: this.parseNumber(data.vol) * this.parseNumber(data.close),
      open: this.parseNumber(data.open),
      timestamp: Date.now(),
      count: parseInt(data.count) || 0
    }

    subscriptions.forEach(sub => sub.callback(ticker))
  }

  private handleOrderBookMessage(message: HuobiWebSocketMessage, subscriptions: WebSocketSubscription[]): void {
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

  private handleTradesMessage(message: HuobiWebSocketMessage, subscriptions: WebSocketSubscription[]): void {
    const data = message.data
    if (!data || !Array.isArray(data)) return
    
    const trades: Trade[] = data.map((trade: any) => ({
      id: trade.id.toString(),
      exchangeTradeId: trade.id.toString(),
      symbol: trade.symbol,
      side: trade.direction === 'buy' ? OrderSide.BUY : OrderSide.SELL,
      amount: this.parseNumber(trade.amount),
      price: this.parseNumber(trade.price),
      createdAt: new Date(trade.ts)
    }))

    subscriptions.forEach(sub => sub.callback(trades))
  }

  private handleUserDataMessage(message: HuobiWebSocketMessage): void {
    const channel = message.ch
    if (!channel) return
    
    const subscriptionKey = `userdata-${channel}`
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
    const channelName = `${channel}.${symbol}`
    const subscribeMessage = {
      sub: channelName
    }
    
    this.sendWebSocketMessage(subscribeMessage)
  }

  private subscribeToUserDataChannels(): void {
    // Subscribe to order and account updates
    const orderChannel = 'orders#btcusdt'
    const tradeChannel = 'trade.clearing#btcusdt'
    
    const orderMessage = {
      sub: orderChannel
    }
    
    const tradeMessage = {
      sub: tradeChannel
    }
    
    this.sendPrivateWebSocketMessage(orderMessage)
    this.sendPrivateWebSocketMessage(tradeMessage)
  }

  private unsubscribeFromChannel(symbol: string, channel: string): void {
    const channelName = `${channel}.${symbol}`
    const unsubscribeMessage = {
      unsub: channelName
    }
    
    this.sendWebSocketMessage(unsubscribeMessage)
  }

  // Market Data Methods
  async getTicker(symbol: string): Promise<Ticker> {
    this.validateSymbol(symbol)
    const formattedSymbol = this.formatSymbol(symbol)
    
    const response = await this.makeRequest({
      method: 'GET',
      url: `/market/detail/merged`,
      params: { symbol: formattedSymbol }
    })

    const data = response.tick
    return {
      symbol: formattedSymbol,
      price: this.parseNumber(data.close),
      bid: this.parseNumber(data.bid),
      ask: this.parseNumber(data.ask),
      high: this.parseNumber(data.high),
      low: this.parseNumber(data.low),
      volume: this.parseNumber(data.vol),
      quoteVolume: this.parseNumber(data.vol) * this.parseNumber(data.close),
      open: this.parseNumber(data.open),
      timestamp: Date.now(),
      count: parseInt(data.count) || 0
    }
  }

  async getTickers(): Promise<Ticker[]> {
    const response = await this.makeRequest({
      method: 'GET',
      url: '/market/tickers'
    })

    return response.data.map((tickerData: any) => ({
      symbol: tickerData.symbol,
      price: this.parseNumber(tickerData.close),
      bid: this.parseNumber(tickerData.bid),
      ask: this.parseNumber(tickerData.ask),
      high: this.parseNumber(tickerData.high),
      low: this.parseNumber(tickerData.low),
      volume: this.parseNumber(tickerData.vol),
      quoteVolume: this.parseNumber(tickerData.vol) * this.parseNumber(tickerData.close),
      open: this.parseNumber(tickerData.open),
      timestamp: Date.now(),
      count: parseInt(tickerData.count) || 0
    }))
  }

  async getOrderBook(symbol: string, limit: number = 100): Promise<OrderBook> {
    this.validateSymbol(symbol)
    const formattedSymbol = this.formatSymbol(symbol)
    
    const response = await this.makeRequest({
      method: 'GET',
      url: '/market/depth',
      params: { 
        symbol: formattedSymbol,
        type: limit <= 5 ? 'step0' : limit <= 10 ? 'step1' : limit <= 20 ? 'step2' : 'step3'
      }
    })

    const bids = response.tick.bids.map(([price, quantity]: [string, string]) => ({
      price: this.parseNumber(price),
      quantity: this.parseNumber(quantity)
    }))

    const asks = response.tick.asks.map(([price, quantity]: [string, string]) => ({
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

  async getCandlesticks(symbol: string, interval: string, limit: number = 2000): Promise<Candlestick[]> {
    this.validateSymbol(symbol)
    const formattedSymbol = this.formatSymbol(symbol)
    
    const huobiInterval = this.mapIntervalToHuobiInterval(interval)
    const response = await this.makeRequest({
      method: 'GET',
      url: '/market/history/kline',
      params: {
        symbol: formattedSymbol,
        period: huobiInterval,
        size: Math.min(limit, 2000) // Huobi max limit is 2000
      }
    })

    return response.data.map((candle: any) => ({
      timestamp: candle.id * 1000,
      open: this.parseNumber(candle.open),
      high: this.parseNumber(candle.high),
      low: this.parseNumber(candle.low),
      close: this.parseNumber(candle.close),
      volume: this.parseNumber(candle.vol),
      closeTime: candle.id * 1000 + this.getIntervalDuration(huobiInterval),
      quoteVolume: this.parseNumber(candle.vol) * this.parseNumber(candle.close),
      count: parseInt(candle.count) || 0
    }))
  }

  // Account Methods
  async getAccount(): Promise<Balance[]> {
    const response = await this.makeSignedRequest({
      method: 'GET',
      url: '/v1/account/accounts'
    })

    const balances: Balance[] = []
    for (const account of response.data) {
      if (account.type === 'spot') {
        const balanceResponse = await this.makeSignedRequest({
          method: 'GET',
          url: `/v1/account/accounts/${account.id}/balance`
        })
        
        for (const balance of balanceResponse.data.list) {
          const total = this.parseNumber(balance.balance)
          if (total > 0) {
            balances.push({
              asset: balance.currency,
              free: this.parseNumber(balance.available),
              locked: this.parseNumber(balance.frozen),
              total
            })
          }
        }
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
      'account-id': 'your-account-id', // This would need to be obtained from account info
      symbol: formattedSymbol,
      type: order.side.toLowerCase(),
      amount: order.amount.toString()
    }

    if (order.price) {
      orderData.price = order.price.toString()
    }

    if (order.clientOrderId) {
      orderData['client-order-id'] = order.clientOrderId
    }

    if (order.stopPrice) {
      orderData['stop-price'] = order.stopPrice.toString()
    }

    if (order.timeInForce) {
      orderData['time-in-force'] = order.timeInForce
    }

    const response = await this.makeSignedRequest({
      method: 'POST',
      url: '/v1/order/orders/place',
      data: orderData
    })

    return {
      orderId: response.data,
      clientOrderId: order.clientOrderId,
      symbol: formattedSymbol,
      status: OrderStatus.OPEN,
      side: order.side,
      type: order.type,
      amount: order.amount,
      filledAmount: 0,
      price: order.price,
      stopPrice: order.stopPrice,
      timestamp: Date.now()
    }
  }

  async getOrder(orderId: string, symbol?: string): Promise<Order> {
    const response = await this.makeSignedRequest({
      method: 'GET',
      url: `/v1/order/orders/${orderId}`
    })

    return this.parseOrder(response.data)
  }

  async getOrders(symbol?: string, limit?: number): Promise<Order[]> {
    const params: any = { states: 'submitted,partial-filled,filled' }
    
    if (symbol) {
      params.symbol = this.formatSymbol(symbol)
    }
    
    if (limit) {
      params.size = limit
    }

    const response = await this.makeSignedRequest({
      method: 'GET',
      url: '/v1/order/orders',
      params
    })

    return response.data.map((order: any) => this.parseOrder(order))
  }

  async getOpenOrders(symbol?: string): Promise<Order[]> {
    const params: any = { states: 'submitted,partial-filled' }
    
    if (symbol) {
      params.symbol = this.formatSymbol(symbol)
    }

    const response = await this.makeSignedRequest({
      method: 'GET',
      url: '/v1/order/orders',
      params
    })

    return response.data.map((order: any) => this.parseOrder(order))
  }

  async cancelOrder(orderId: string, symbol?: string): Promise<Order> {
    const response = await this.makeSignedRequest({
      method: 'POST',
      url: `/v1/order/orders/${orderId}/submitcancel`
    })

    return this.parseOrder(response.data)
  }

  async cancelAllOrders(symbol?: string): Promise<Order[]> {
    const params: any = {}
    
    if (symbol) {
      params.symbol = this.formatSymbol(symbol)
    }

    const response = await this.makeSignedRequest({
      method: 'POST',
      url: '/v1/order/orders/batchcancel',
      data: params
    })

    return response.data.success.map((orderId: string) => ({
      id: orderId,
      symbol: symbol || '',
      status: OrderStatus.CANCELLED,
      side: OrderSide.BUY,
      type: OrderType.MARKET,
      amount: 0,
      filledAmount: 0,
      createdAt: new Date(),
      updatedAt: new Date()
    }))
  }

  // Trade Methods
  async getTrades(symbol?: string, limit?: number): Promise<Trade[]> {
    const formattedSymbol = symbol ? this.formatSymbol(symbol) : 'btcusdt'
    const response = await this.makeRequest({
      method: 'GET',
      url: '/market/history/trade',
      params: { 
        symbol: formattedSymbol,
        size: Math.min(limit || 100, 2000) // Huobi max limit is 2000
      }
    })

    const trades: Trade[] = []
    for (const tradeData of response.data) {
      trades.push(...tradeData.data.map((trade: any) => this.parseTrade(trade)))
    }

    return trades
  }

  async getMyTrades(symbol?: string, limit?: number): Promise<Trade[]> {
    const params: any = {}
    
    if (symbol) {
      params.symbol = this.formatSymbol(symbol)
    }
    
    if (limit) {
      params.size = limit
    }

    const response = await this.makeSignedRequest({
      method: 'GET',
      url: '/v1/order/matchresults',
      params
    })

    return response.data.map((trade: any) => this.parseTrade(trade))
  }

  // WebSocket Methods
  async subscribeTicker(symbol: string, callback: (ticker: Ticker) => void): Promise<void> {
    this.validateSymbol(symbol)
    const formattedSymbol = this.formatSymbol(symbol)
    const subscriptionKey = `${formattedSymbol}-market.detail`
    
    // Initialize subscription array if not exists
    if (!this.subscriptions.has(subscriptionKey)) {
      this.subscriptions.set(subscriptionKey, [])
    }
    
    // Add subscription
    this.subscriptions.get(subscriptionKey)!.push({
      symbol: formattedSymbol,
      channel: 'market.detail',
      callback
    })
    
    // Subscribe to WebSocket channel
    this.subscribeToChannel(formattedSymbol, 'market.detail')
    
    console.log(`Subscribed to ticker for ${formattedSymbol}`)
  }

  async subscribeOrderBook(symbol: string, callback: (orderBook: OrderBook) => void): Promise<void> {
    this.validateSymbol(symbol)
    const formattedSymbol = this.formatSymbol(symbol)
    const subscriptionKey = `${formattedSymbol}-market.depth`
    
    // Initialize subscription array if not exists
    if (!this.subscriptions.has(subscriptionKey)) {
      this.subscriptions.set(subscriptionKey, [])
    }
    
    // Add subscription
    this.subscriptions.get(subscriptionKey)!.push({
      symbol: formattedSymbol,
      channel: 'market.depth',
      callback
    })
    
    // Subscribe to WebSocket channel
    this.subscribeToChannel(formattedSymbol, 'market.depth')
    
    console.log(`Subscribed to order book for ${formattedSymbol}`)
  }

  async subscribeTrades(symbol: string, callback: (trades: Trade[]) => void): Promise<void> {
    this.validateSymbol(symbol)
    const formattedSymbol = this.formatSymbol(symbol)
    const subscriptionKey = `${formattedSymbol}-market.trade`
    
    // Initialize subscription array if not exists
    if (!this.subscriptions.has(subscriptionKey)) {
      this.subscriptions.set(subscriptionKey, [])
    }
    
    // Add subscription
    this.subscriptions.get(subscriptionKey)!.push({
      symbol: formattedSymbol,
      channel: 'market.trade',
      callback
    })
    
    // Subscribe to WebSocket channel
    this.subscribeToChannel(formattedSymbol, 'market.trade')
    
    console.log(`Subscribed to trades for ${formattedSymbol}`)
  }

  async subscribeUserData(callback: (data: any) => void): Promise<void> {
    // Subscribe to order and trade updates
    const channels = ['orders#btcusdt', 'trade.clearing#btcusdt']
    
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
      url: '/v1/common/timestamp'
    })
    return response.data * 1000 // Convert to milliseconds
  }

  // Authentication and Request Signing
  protected async signRequest(config: AxiosRequestConfig): Promise<AxiosRequestConfig> {
    const credentials = this.credentials as HuobiCredentials
    const timestamp = Date.now()
    
    // Create message to sign
    const method = config.method?.toUpperCase() || 'GET'
    const path = config.url?.replace(this.config.baseUrl, '') || '/'
    const queryString = new URLSearchParams(config.params || {}).toString()
    const body = config.data ? JSON.stringify(config.data) : ''
    
    const message = `${method}\n${path}\n${queryString ? '?' + queryString : ''}\n${body}`
    
    // Create signature
    const signature = crypto
      .createHmac('sha256', credentials.secret)
      .update(message)
      .digest('hex')

    // Add headers
    config.headers = config.headers || {}
    config.headers['AccessKey'] = credentials.apiKey
    config.headers['Signature'] = signature
    config.headers['Timestamp'] = timestamp.toString()
    config.headers['Content-Type'] = 'application/json'

    return config
  }

  // Helper Methods
  private getIntervalDuration(interval: string): number {
    const intervalMap: Record<string, number> = {
      '1min': 60 * 1000, // 1 minute
      '5min': 5 * 60 * 1000, // 5 minutes
      '15min': 15 * 60 * 1000, // 15 minutes
      '30min': 30 * 60 * 1000, // 30 minutes
      '60min': 60 * 60 * 1000, // 1 hour
      '1day': 24 * 60 * 60 * 1000, // 1 day
      '1week': 7 * 24 * 60 * 60 * 1000, // 1 week
      '1mon': 30 * 24 * 60 * 60 * 1000, // 1 month
      '1year': 365 * 24 * 60 * 60 * 1000 // 1 year
    }
    
    return intervalMap[interval] || 60 * 1000
  }

  // Parsing Methods
  private parseOrder(data: any): Order {
    return {
      id: data.id,
      clientOrderId: data['client-order-id'],
      exchangeOrderId: data.id,
      symbol: data.symbol,
      status: this.mapOrderStatus(data.state),
      side: data.type === 'buy-limit' || data.type === 'buy-market' ? OrderSide.BUY : OrderSide.SELL,
      type: this.mapOrderType(data.type),
      amount: this.parseNumber(data['field-amount']),
      filledAmount: this.parseNumber(data['field-cash-amount']),
      price: data.price ? this.parseNumber(data.price) : undefined,
      stopPrice: data['stop-price'] ? this.parseNumber(data['stop-price']) : undefined,
      fee: data['field-fees'] ? this.parseNumber(data['field-fees']) : undefined,
      feeCurrency: data['fee-currency'],
      createdAt: new Date(data['created-at']),
      updatedAt: new Date(data['created-at']),
      executedAt: data['finished-at'] ? new Date(data['finished-at']) : undefined
    }
  }

  private parseTrade(data: any): Trade {
    return {
      id: data.id,
      exchangeTradeId: data.id,
      symbol: data.symbol,
      side: data.type === 'buy' ? OrderSide.BUY : OrderSide.SELL,
      amount: this.parseNumber(data['field-amount']),
      price: this.parseNumber(data.price),
      fee: data['field-fees'] ? this.parseNumber(data['field-fees']) : undefined,
      feeCurrency: data['fee-currency'],
      createdAt: new Date(data['created-at'])
    }
  }

  // Mapping Methods
  private mapOrderType(type: string): OrderType {
    const typeMap: Record<string, OrderType> = {
      'buy-limit': OrderType.LIMIT,
      'sell-limit': OrderType.LIMIT,
      'buy-market': OrderType.MARKET,
      'sell-market': OrderType.MARKET,
      'buy-ioc': OrderType.LIMIT,
      'sell-ioc': OrderType.LIMIT,
      'buy-limit-maker': OrderType.LIMIT,
      'sell-limit-maker': OrderType.LIMIT
    }
    return typeMap[type] || OrderType.LIMIT
  }

  private mapOrderStatus(status: string): OrderStatus {
    const statusMap: Record<string, OrderStatus> = {
      'submitted': OrderStatus.OPEN,
      'partial-filled': OrderStatus.PARTIALLY_FILLED,
      'filled': OrderStatus.FILLED,
      'canceled': OrderStatus.CANCELLED,
      'partial-canceled': OrderStatus.PARTIALLY_CANCELLED
    }
    return statusMap[status] || OrderStatus.OPEN
  }

  private mapIntervalToHuobiInterval(interval: string): string {
    const intervalMap: Record<string, string> = {
      '1m': '1min',
      '5m': '5min',
      '15m': '15min',
      '30m': '30min',
      '1h': '60min',
      '1d': '1day',
      '1w': '1week',
      '1M': '1mon',
      '1y': '1year'
    }
    
    const huobiInterval = intervalMap[interval]
    if (!huobiInterval) {
      throw new Error(`Invalid interval: ${interval}. Valid intervals: ${Object.keys(intervalMap).join(', ')}`)
    }
    
    return huobiInterval
  }

  protected formatSymbol(symbol: string): string {
    // Huobi uses format like 'btcusdt'
    return symbol.toLowerCase().replace('/', '').replace('-', '')
  }
}