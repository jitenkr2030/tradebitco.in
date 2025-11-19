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

export interface KuCoinCredentials extends ExchangeCredentials {
  apiKey: string
  secret: string
  passphrase: string
}

export interface KuCoinConfig extends ExchangeConfig {
  baseUrl: string
  sandbox: boolean
  websocketUrl: string
  websocketPrivateUrl: string
}

interface WebSocketSubscription {
  symbol: string
  channel: string
  callback: (data: any) => void
}

interface KuCoinWebSocketMessage {
  type?: string
  topic?: string
  subject?: string
  channel?: string
  data?: any
  [key: string]: any
}

export class KuCoinAdapter extends BaseExchangeAdapter {
  exchangeName = 'KuCoin'
  config: KuCoinConfig = {
    baseUrl: 'https://api.kucoin.com',
    sandbox: false,
    websocketUrl: 'wss://ws-api.kucoin.com',
    websocketPrivateUrl: 'wss://ws-api.kucoin.com',
    features: {
      spot: true,
      margin: true,
      futures: false,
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
  private token: string = ''
  private tokenExpiresAt: number = 0

  constructor(credentials: KuCoinCredentials) {
    super(credentials)
    if (credentials.sandbox) {
      this.config.baseUrl = 'https://openapi-sandbox.kucoin.com'
      this.config.websocketUrl = 'wss://ws-api-sandbox.kucoin.com'
      this.config.websocketPrivateUrl = 'wss://ws-api-sandbox.kucoin.com'
      this.config.sandbox = true
    }
  }

  async initialize(): Promise<void> {
    try {
      // Test connection by getting server time
      const serverTime = await this.getServerTime()
      console.log('KuCoin adapter initialized successfully')
      
      // Get WebSocket token
      await this.getWebSocketToken()
      
      // Initialize WebSocket connections
      await this.initializeWebSocket()
      await this.initializePrivateWebSocket()
    } catch (error) {
      throw new Error(`Failed to initialize KuCoin adapter: ${error.message}`)
    }
  }

  async close(): Promise<void> {
    console.log('KuCoin adapter closed')
    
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

  private async getWebSocketToken(): Promise<void> {
    try {
      const response = await this.makeSignedRequest({
        method: 'POST',
        url: '/api/v1/bullet-public'
      })

      this.token = response.result.token
      this.tokenExpiresAt = Date.now() + response.result.instanceServers[0].pingInterval * 1000
      
      console.log('WebSocket token obtained successfully')
    } catch (error) {
      throw new Error(`Failed to get WebSocket token: ${error.message}`)
    }
  }

  private async initializeWebSocket(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        const wsUrl = `${this.config.websocketUrl}?token=${this.token}&acceptUserMessage=true`
        this.ws = new WebSocket(wsUrl)
        
        this.ws.on('open', () => {
          console.log('KuCoin WebSocket connected')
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
          console.error('KuCoin WebSocket error:', error)
          if (!this.isConnected) {
            reject(error)
          }
        })

        this.ws.on('close', () => {
          console.log('KuCoin WebSocket disconnected')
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
        const wsUrl = `${this.config.websocketPrivateUrl}?token=${this.token}&acceptUserMessage=true`
        this.privateWs = new WebSocket(wsUrl)
        
        this.privateWs.on('open', () => {
          console.log('KuCoin Private WebSocket connected')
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
          console.error('KuCoin Private WebSocket error:', error)
          if (!this.isPrivateConnected) {
            reject(error)
          }
        })

        this.privateWs.on('close', () => {
          console.log('KuCoin Private WebSocket disconnected')
          this.isPrivateConnected = false
        })

      } catch (error) {
        reject(error)
      }
    })
  }

  private authenticate(): void {
    const credentials = this.credentials as KuCoinCredentials
    const timestamp = Date.now()
    
    const signature = crypto
      .createHmac('sha256', credentials.secret)
      .update(`${timestamp}GET/user/info`)
      .digest('base64')
    
    const authMessage = {
      type: 'auth',
      apiKey: credentials.apiKey,
      passphrase: credentials.passphrase,
      timestamp,
      signature
    }
    
    this.sendPrivateWebSocketMessage(authMessage)
  }

  private handleReconnect(): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++
      console.log(`Attempting to reconnect... (${this.reconnectAttempts}/${this.maxReconnectAttempts})`)
      
      setTimeout(async () => {
        try {
          // Refresh token if needed
          if (Date.now() > this.tokenExpiresAt) {
            await this.getWebSocketToken()
          }
          
          this.initializeWebSocket().catch(error => {
            console.error('Failed to reconnect:', error)
          })
        } catch (error) {
          console.error('Failed to refresh token:', error)
        }
      }, this.reconnectInterval)
    } else {
      console.error('Max reconnection attempts reached')
    }
  }

  private handleWebSocketMessage(message: KuCoinWebSocketMessage): void {
    if (message.type === 'welcome') {
      console.log('Welcome message received')
    } else if (message.type === 'ack') {
      console.log('Acknowledgment received')
    } else if (message.type === 'message') {
      // This is a data message
      this.handleDataMessage(message)
    }
  }

  private handlePrivateWebSocketMessage(message: KuCoinWebSocketMessage): void {
    if (message.type === 'welcome') {
      console.log('Private welcome message received')
    } else if (message.type === 'ack') {
      console.log('Private acknowledgment received')
    } else if (message.type === 'auth') {
      console.log('Authentication status:', message)
      if (message.success === true) {
        console.log('Successfully authenticated with KuCoin')
        // Subscribe to user data channels
        this.subscribeToUserDataChannels()
      }
    } else if (message.type === 'message') {
      // User data messages
      this.handleUserDataMessage(message)
    }
  }

  private handleDataMessage(message: KuCoinWebSocketMessage): void {
    const topic = message.topic
    if (!topic) return
    
    // Extract symbol and channel from topic
    const topicParts = topic.split(':')
    const channel = topicParts[0]
    const symbol = topicParts[1]
    
    if (!symbol) return
    
    const subscriptionKey = `${symbol}-${channel}`
    const subscriptions = this.subscriptions.get(subscriptionKey) || []
    
    if (subscriptions.length > 0) {
      if (channel === 'marketTicker') {
        this.handleTickerMessage(message, subscriptions)
      } else if (channel === 'marketLevel2') {
        this.handleOrderBookMessage(message, subscriptions)
      } else if (channel === 'marketMatchExecution') {
        this.handleTradesMessage(message, subscriptions)
      }
    }
  }

  private handleTickerMessage(message: KuCoinWebSocketMessage, subscriptions: WebSocketSubscription[]): void {
    const data = message.data
    if (!data) return
    
    const ticker: Ticker = {
      symbol: data.symbol,
      price: this.parseNumber(data.last),
      bid: this.parseNumber(data.bestBid),
      ask: this.parseNumber(data.bestAsk),
      high: this.parseNumber(data.high),
      low: this.parseNumber(data.low),
      volume: this.parseNumber(data.vol),
      quoteVolume: this.parseNumber(data.volValue),
      open: this.parseNumber(data.open),
      timestamp: Date.now(),
      count: parseInt(data.tradeCount) || 0
    }

    subscriptions.forEach(sub => sub.callback(ticker))
  }

  private handleOrderBookMessage(message: KuCoinWebSocketMessage, subscriptions: WebSocketSubscription[]): void {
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

  private handleTradesMessage(message: KuCoinWebSocketMessage, subscriptions: WebSocketSubscription[]): void {
    const data = message.data
    if (!data) return
    
    const trade: Trade = {
      id: data.tradeId,
      exchangeTradeId: data.tradeId,
      symbol: data.symbol,
      side: data.side as OrderSide,
      amount: this.parseNumber(data.size),
      price: this.parseNumber(data.price),
      createdAt: new Date(data.ts)
    }

    subscriptions.forEach(sub => sub.callback([trade]))
  }

  private handleUserDataMessage(message: KuCoinWebSocketMessage): void {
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
    const topic = `${channel}:${symbol}`
    const subscribeMessage = {
      type: 'subscribe',
      topic,
      privateChannel: false,
      response: true
    }
    
    this.sendWebSocketMessage(subscribeMessage)
  }

  private subscribeToUserDataChannels(): void {
    // Subscribe to order and balance updates
    const orderTopic = '/spotMarket/tradeOrders'
    const balanceTopic = '/account/balance'
    
    const orderMessage = {
      type: 'subscribe',
      topic: orderTopic,
      privateChannel: true,
      response: true
    }
    
    const balanceMessage = {
      type: 'subscribe',
      topic: balanceTopic,
      privateChannel: true,
      response: true
    }
    
    this.sendPrivateWebSocketMessage(orderMessage)
    this.sendPrivateWebSocketMessage(balanceMessage)
  }

  private unsubscribeFromChannel(symbol: string, channel: string): void {
    const topic = `${channel}:${symbol}`
    const unsubscribeMessage = {
      type: 'unsubscribe',
      topic,
      privateChannel: false,
      response: true
    }
    
    this.sendWebSocketMessage(unsubscribeMessage)
  }

  // Market Data Methods
  async getTicker(symbol: string): Promise<Ticker> {
    this.validateSymbol(symbol)
    const formattedSymbol = this.formatSymbol(symbol)
    
    const response = await this.makeRequest({
      method: 'GET',
      url: `/api/v1/market/orderbook/level1`,
      params: { symbol: formattedSymbol }
    })

    const data = response.data
    return {
      symbol: data.symbol,
      price: this.parseNumber(data.price),
      bid: this.parseNumber(data.bestBid),
      ask: this.parseNumber(data.bestAsk),
      high: this.parseNumber(data.high24h),
      low: this.parseNumber(data.low24h),
      volume: this.parseNumber(data.vol24h),
      quoteVolume: this.parseNumber(data.volValue24h),
      open: this.parseNumber(data.open24h),
      timestamp: Date.now(),
      count: parseInt(data.tradeCount24h) || 0
    }
  }

  async getTickers(): Promise<Ticker[]> {
    const response = await this.makeRequest({
      method: 'GET',
      url: '/api/v1/market/allTickers'
    })

    return response.data.ticker.map((tickerData: any) => ({
      symbol: tickerData.symbol,
      price: this.parseNumber(tickerData.last),
      bid: this.parseNumber(tickerData.buy),
      ask: this.parseNumber(tickerData.sell),
      high: this.parseNumber(tickerData.high),
      low: this.parseNumber(tickerData.low),
      volume: this.parseNumber(tickerData.vol),
      quoteVolume: this.parseNumber(tickerData.volValue),
      open: this.parseNumber(tickerData.open),
      timestamp: Date.now(),
      count: parseInt(tickerData.tradeCount) || 0
    }))
  }

  async getOrderBook(symbol: string, limit: number = 100): Promise<OrderBook> {
    this.validateSymbol(symbol)
    const formattedSymbol = this.formatSymbol(symbol)
    
    const response = await this.makeRequest({
      method: 'GET',
      url: '/api/v3/market/orderbook/level2',
      params: { 
        symbol: formattedSymbol,
        limit: Math.min(limit, 100) // KuCoin max limit is 100
      }
    })

    const bids = response.data.bids.map(([price, quantity]: [string, string]) => ({
      price: this.parseNumber(price),
      quantity: this.parseNumber(quantity)
    }))

    const asks = response.data.asks.map(([price, quantity]: [string, string]) => ({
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
    
    const kucoinInterval = this.mapIntervalToKuCoinInterval(interval)
    const response = await this.makeRequest({
      method: 'GET',
      url: '/api/v1/market/candles',
      params: {
        symbol: formattedSymbol,
        type: kucoinInterval,
        limit: Math.min(limit, 1500) // KuCoin max limit is 1500
      }
    })

    return response.data.map((candle: any) => ({
      timestamp: parseInt(candle[0]) * 1000,
      open: this.parseNumber(candle[1]),
      close: this.parseNumber(candle[2]),
      high: this.parseNumber(candle[3]),
      low: this.parseNumber(candle[4]),
      volume: this.parseNumber(candle[5]),
      closeTime: parseInt(candle[0]) * 1000 + this.getIntervalDuration(kucoinInterval),
      quoteVolume: this.parseNumber(candle[6])
    }))
  }

  // Account Methods
  async getAccount(): Promise<Balance[]> {
    const response = await this.makeSignedRequest({
      method: 'GET',
      url: '/api/v1/accounts'
    })

    const balances: Balance[] = []
    for (const account of response.data) {
      if (account.type === 'trade') {
        const total = this.parseNumber(account.balance)
        if (total > 0) {
          balances.push({
            asset: account.currency,
            free: this.parseNumber(account.available),
            locked: this.parseNumber(account.holds),
            total
          })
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
      symbol: formattedSymbol,
      side: order.side,
      type: this.mapOrderType(order.type),
      size: order.amount.toString()
    }

    if (order.price) {
      orderData.price = order.price.toString()
    }

    if (order.clientOrderId) {
      orderData.clientOid = order.clientOrderId
    }

    if (order.stopPrice) {
      orderData.stopPrice = order.stopPrice.toString()
    }

    if (order.timeInForce) {
      orderData.timeInForce = order.timeInForce
    }

    if (order.postOnly) {
      orderData.postOnly = order.postOnly
    }

    if (order.hidden) {
      orderData.hidden = order.hidden
    }

    const response = await this.makeSignedRequest({
      method: 'POST',
      url: '/api/v1/orders',
      data: orderData
    })

    return {
      orderId: response.data.orderId,
      clientOrderId: response.data.clientOid,
      symbol: response.data.symbol,
      status: this.mapOrderStatus(response.data.status),
      side: response.data.side as OrderSide,
      type: this.mapOrderType(response.data.type),
      amount: this.parseNumber(response.data.size),
      filledAmount: this.parseNumber(response.data.filledSize),
      price: response.data.price ? this.parseNumber(response.data.price) : undefined,
      stopPrice: response.data.stopPrice ? this.parseNumber(response.data.stopPrice) : undefined,
      timestamp: Date.now()
    }
  }

  async getOrder(orderId: string, symbol?: string): Promise<Order> {
    const response = await this.makeSignedRequest({
      method: 'GET',
      url: `/api/v1/orders/${orderId}`
    })

    return this.parseOrder(response.data)
  }

  async getOrders(symbol?: string, limit?: number): Promise<Order[]> {
    const params: any = {}
    
    if (symbol) {
      params.symbol = this.formatSymbol(symbol)
    }
    
    if (limit) {
      params.pageSize = limit
    }

    const response = await this.makeSignedRequest({
      method: 'GET',
      url: '/api/v1/orders',
      params
    })

    return response.data.items.map((order: any) => this.parseOrder(order))
  }

  async getOpenOrders(symbol?: string): Promise<Order[]> {
    const params: any = { status: 'active' }
    
    if (symbol) {
      params.symbol = this.formatSymbol(symbol)
    }

    const response = await this.makeSignedRequest({
      method: 'GET',
      url: '/api/v1/orders',
      params
    })

    return response.data.items.map((order: any) => this.parseOrder(order))
  }

  async cancelOrder(orderId: string, symbol?: string): Promise<Order> {
    const response = await this.makeSignedRequest({
      method: 'DELETE',
      url: `/api/v1/orders/${orderId}`
    })

    return this.parseOrder(response.data)
  }

  async cancelAllOrders(symbol?: string): Promise<Order[]> {
    const params: any = {}
    
    if (symbol) {
      params.symbol = this.formatSymbol(symbol)
    }

    const response = await this.makeSignedRequest({
      method: 'DELETE',
      url: '/api/v1/orders',
      params
    })

    return response.data.cancelledOrderIds.map((orderId: string) => ({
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
    const formattedSymbol = symbol ? this.formatSymbol(symbol) : 'BTC-USDT'
    const response = await this.makeRequest({
      method: 'GET',
      url: '/api/v1/market/histories',
      params: { 
        symbol: formattedSymbol,
        limit: Math.min(limit || 100, 500) // KuCoin max limit is 500
      }
    })

    return response.data.map((trade: any) => this.parseTrade(trade))
  }

  async getMyTrades(symbol?: string, limit?: number): Promise<Trade[]> {
    const params: any = {}
    
    if (symbol) {
      params.symbol = this.formatSymbol(symbol)
    }
    
    if (limit) {
      params.pageSize = limit
    }

    const response = await this.makeSignedRequest({
      method: 'GET',
      url: '/api/v1/fills',
      params
    })

    return response.data.items.map((trade: any) => this.parseTrade(trade))
  }

  // WebSocket Methods
  async subscribeTicker(symbol: string, callback: (ticker: Ticker) => void): Promise<void> {
    this.validateSymbol(symbol)
    const formattedSymbol = this.formatSymbol(symbol)
    const subscriptionKey = `${formattedSymbol}-marketTicker`
    
    // Initialize subscription array if not exists
    if (!this.subscriptions.has(subscriptionKey)) {
      this.subscriptions.set(subscriptionKey, [])
    }
    
    // Add subscription
    this.subscriptions.get(subscriptionKey)!.push({
      symbol: formattedSymbol,
      channel: 'marketTicker',
      callback
    })
    
    // Subscribe to WebSocket channel
    this.subscribeToChannel(formattedSymbol, 'marketTicker')
    
    console.log(`Subscribed to ticker for ${formattedSymbol}`)
  }

  async subscribeOrderBook(symbol: string, callback: (orderBook: OrderBook) => void): Promise<void> {
    this.validateSymbol(symbol)
    const formattedSymbol = this.formatSymbol(symbol)
    const subscriptionKey = `${formattedSymbol}-marketLevel2`
    
    // Initialize subscription array if not exists
    if (!this.subscriptions.has(subscriptionKey)) {
      this.subscriptions.set(subscriptionKey, [])
    }
    
    // Add subscription
    this.subscriptions.get(subscriptionKey)!.push({
      symbol: formattedSymbol,
      channel: 'marketLevel2',
      callback
    })
    
    // Subscribe to WebSocket channel
    this.subscribeToChannel(formattedSymbol, 'marketLevel2')
    
    console.log(`Subscribed to order book for ${formattedSymbol}`)
  }

  async subscribeTrades(symbol: string, callback: (trades: Trade[]) => void): Promise<void> {
    this.validateSymbol(symbol)
    const formattedSymbol = this.formatSymbol(symbol)
    const subscriptionKey = `${formattedSymbol}-marketMatchExecution`
    
    // Initialize subscription array if not exists
    if (!this.subscriptions.has(subscriptionKey)) {
      this.subscriptions.set(subscriptionKey, [])
    }
    
    // Add subscription
    this.subscriptions.get(subscriptionKey)!.push({
      symbol: formattedSymbol,
      channel: 'marketMatchExecution',
      callback
    })
    
    // Subscribe to WebSocket channel
    this.subscribeToChannel(formattedSymbol, 'marketMatchExecution')
    
    console.log(`Subscribed to trades for ${formattedSymbol}`)
  }

  async subscribeUserData(callback: (data: any) => void): Promise<void> {
    // Subscribe to order and balance updates
    const channels = ['/spotMarket/tradeOrders', '/account/balance']
    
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
      url: '/api/v1/timestamp'
    })
    return response.data * 1000 // Convert to milliseconds
  }

  // Authentication and Request Signing
  protected async signRequest(config: AxiosRequestConfig): Promise<AxiosRequestConfig> {
    const credentials = this.credentials as KuCoinCredentials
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
      .digest('base64')

    // Add headers
    config.headers = config.headers || {}
    config.headers['KC-API-KEY'] = credentials.apiKey
    config.headers['KC-API-SIGN'] = signature
    config.headers['KC-API-TIMESTAMP'] = timestamp.toString()
    config.headers['KC-API-PASSPHRASE'] = credentials.passphrase
    config.headers['KC-API-KEY-VERSION'] = '2'
    config.headers['Content-Type'] = 'application/json'

    return config
  }

  // Helper Methods
  private getIntervalDuration(interval: string): number {
    const intervalMap: Record<string, number> = {
      '1min': 60 * 1000, // 1 minute
      '3min': 3 * 60 * 1000, // 3 minutes
      '5min': 5 * 60 * 1000, // 5 minutes
      '15min': 15 * 60 * 1000, // 15 minutes
      '30min': 30 * 60 * 1000, // 30 minutes
      '1hour': 60 * 60 * 1000, // 1 hour
      '2hour': 2 * 60 * 60 * 1000, // 2 hours
      '4hour': 4 * 60 * 60 * 1000, // 4 hours
      '6hour': 6 * 60 * 60 * 1000, // 6 hours
      '8hour': 8 * 60 * 60 * 1000, // 8 hours
      '12hour': 12 * 60 * 60 * 1000, // 12 hours
      '1day': 24 * 60 * 60 * 1000, // 1 day
      '1week': 7 * 24 * 60 * 60 * 1000 // 1 week
    }
    
    return intervalMap[interval] || 60 * 1000
  }

  // Parsing Methods
  private parseOrder(data: any): Order {
    return {
      id: data.id,
      clientOrderId: data.clientOid,
      exchangeOrderId: data.id,
      symbol: data.symbol,
      status: this.mapOrderStatus(data.status),
      side: data.side as OrderSide,
      type: this.mapOrderType(data.type),
      amount: this.parseNumber(data.size),
      filledAmount: this.parseNumber(data.filledSize),
      price: data.price ? this.parseNumber(data.price) : undefined,
      stopPrice: data.stopPrice ? this.parseNumber(data.stopPrice) : undefined,
      fee: data.fee ? this.parseNumber(data.fee) : undefined,
      feeCurrency: data.feeCurrency,
      createdAt: new Date(data.createdAt),
      updatedAt: new Date(data.updatedAt),
      executedAt: data.tradeId ? new Date(data.updatedAt) : undefined
    }
  }

  private parseTrade(data: any): Trade {
    return {
      id: data.tradeId,
      exchangeTradeId: data.tradeId,
      symbol: data.symbol,
      side: data.side as OrderSide,
      amount: this.parseNumber(data.size),
      price: this.parseNumber(data.price),
      fee: data.fee ? this.parseNumber(data.fee) : undefined,
      feeCurrency: data.feeCurrency,
      createdAt: new Date(data.tradeCreatedAt)
    }
  }

  // Mapping Methods
  private mapOrderType(type: OrderType): string {
    const typeMap: Record<OrderType, string> = {
      [OrderType.MARKET]: 'market',
      [OrderType.LIMIT]: 'limit',
      [OrderType.STOP]: 'stop',
      [OrderType.STOP_LIMIT]: 'stop_limit',
      [OrderType.TAKE_PROFIT]: 'limit',
      [OrderType.TAKE_PROFIT_LIMIT]: 'limit',
      [OrderType.TRAILING_STOP]: 'stop'
    }
    return typeMap[type] || 'limit'
  }

  private mapOrderStatus(status: string): OrderStatus {
    const statusMap: Record<string, OrderStatus> = {
      'match': OrderStatus.FILLED,
      'open': OrderStatus.OPEN,
      'done': OrderStatus.FILLED,
      'canceled': OrderStatus.CANCELLED,
      'rejected': OrderStatus.REJECTED
    }
    return statusMap[status] || OrderStatus.OPEN
  }

  private mapIntervalToKuCoinInterval(interval: string): string {
    const intervalMap: Record<string, string> = {
      '1m': '1min',
      '3m': '3min',
      '5m': '5min',
      '15m': '15min',
      '30m': '30min',
      '1h': '1hour',
      '2h': '2hour',
      '4h': '4hour',
      '6h': '6hour',
      '8h': '8hour',
      '12h': '12hour',
      '1d': '1day',
      '1w': '1week'
    }
    
    const kucoinInterval = intervalMap[interval]
    if (!kucoinInterval) {
      throw new Error(`Invalid interval: ${interval}. Valid intervals: ${Object.keys(intervalMap).join(', ')}`)
    }
    
    return kucoinInterval
  }

  protected formatSymbol(symbol: string): string {
    // KuCoin uses format like 'BTC-USDT'
    return symbol.toUpperCase().replace('/', '-')
  }
}