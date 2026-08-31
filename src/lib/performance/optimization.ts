/**
 * Performance Optimization System
 * 
 * Advanced caching, query optimization, and performance monitoring
 * for high-frequency trading applications
 */

import { EventEmitter } from 'events'

export interface CacheEntry<T> {
  key: string
  value: T
  timestamp: Date
  ttl: number
  accessCount: number
  lastAccessed: Date
  size: number
  metadata?: Record<string, any>
}

export interface CacheStats {
  totalEntries: number
  totalSize: number
  hitCount: number
  missCount: number
  hitRate: number
  evictionCount: number
  averageAccessTime: number
  memoryUsage: number
}

export interface QueryPlan {
  id: string
  query: string
  parameters: Record<string, any>
  executionTime: number
  rowsReturned: number
  bytesReturned: number
  cacheHit: boolean
  indexesUsed: string[]
  scanType: 'index_scan' | 'full_scan' | 'range_scan'
  cost: number
  timestamp: Date
}

export interface PerformanceMetrics {
  timestamp: Date
  cpu: {
    usage: number
    loadAverage: number
    cores: number
  }
  memory: {
    total: number
    used: number
    free: number
    cache: number
    buffer: number
  }
  database: {
    connections: number
    activeQueries: number
    slowQueries: number
    averageQueryTime: number
  }
  network: {
    latency: number
    throughput: number
    errorRate: number
  }
  cache: {
    hitRate: number
    missRate: number
    evictionRate: number
    averageSize: number
  }
  api: {
    requestsPerSecond: number
    averageResponseTime: number
    errorRate: number
    p95ResponseTime: number
    p99ResponseTime: number
  }
}

export interface OptimizationConfig {
  cache: {
    maxSize: number // in MB
    defaultTTL: number // in milliseconds
    cleanupInterval: number // in milliseconds
    enableCompression: boolean
    enableSerialization: boolean
    strategies: ('lru' | 'lfu' | 'fifo' | 'random')[]
  }
  database: {
    enableQueryOptimization: boolean
    enableConnectionPooling: boolean
    maxConnections: number
    queryTimeout: number
    slowQueryThreshold: number
    enableIndexHints: boolean
  }
  api: {
    enableRateLimiting: boolean
    enableCaching: boolean
    enableCompression: boolean
    maxConcurrentRequests: number
    requestTimeout: number
  }
  monitoring: {
    enableMetricsCollection: boolean
    metricsInterval: number // in milliseconds
    enableAlerting: boolean
    alertThresholds: {
      cpu: number
      memory: number
      responseTime: number
      errorRate: number
    }
  }
}

export interface QueryOptimization {
  id: string
  originalQuery: string
  optimizedQuery: string
  optimizationType: 'index_suggestion' | 'query_rewrite' | 'join_optimization' | 'partition_pruning'
  estimatedImprovement: number
  confidence: number
  timestamp: Date
  applied: boolean
}

export class PerformanceOptimizer extends EventEmitter {
  private cache: Map<string, CacheEntry<any>> = new Map()
  private cacheStats: CacheStats
  private queryPlans: Map<string, QueryPlan[]> = new Map()
  private performanceMetrics: PerformanceMetrics[]
  private optimizationConfig: OptimizationConfig
  private isRunning: boolean = false
  private intervals: Map<string, NodeJS.Timeout> = new Map()
  private queryOptimizations: Map<string, QueryOptimization[]> = new Map()
  private rateLimiters: Map<string, { count: number; resetTime: Date }> = new Map()

  constructor(config: OptimizationConfig) {
    super()
    this.optimizationConfig = config
    this.cacheStats = this.initializeCacheStats()
    this.startOptimization()
  }

  /**
   * Initialize cache statistics
   */
  private initializeCacheStats(): CacheStats {
    return {
      totalEntries: 0,
      totalSize: 0,
      hitCount: 0,
      missCount: 0,
      hitRate: 0,
      evictionCount: 0,
      averageAccessTime: 0,
      memoryUsage: 0
    }
  }

  /**
   * Start performance optimization
   */
  private startOptimization(): void {
    if (this.isRunning) return

    this.isRunning = true

    // Start cache cleanup
    if (this.optimizationConfig.cache.cleanupInterval > 0) {
      const cleanupInterval = setInterval(() => {
        this.cleanupCache()
      }, this.optimizationConfig.cache.cleanupInterval)
      this.intervals.set('cacheCleanup', cleanupInterval)
    }

    // Start metrics collection
    if (this.optimizationConfig.monitoring.enableMetricsCollection) {
      const metricsInterval = setInterval(() => {
        this.collectMetrics()
      }, this.optimizationConfig.monitoring.metricsInterval)
      this.intervals.set('metricsCollection', metricsInterval)
    }

    // Start rate limiter cleanup
    const rateLimitInterval = setInterval(() => {
      this.cleanupRateLimiters()
    }, 60000) // Every minute
    this.intervals.set('rateLimitCleanup', rateLimitInterval)

    console.log('Performance optimization started')
  }

  /**
   * Cache operations
   */

  /**
   * Set cache entry
   */
  set<T>(key: string, value: T, ttl: number = this.optimizationConfig.cache.defaultTTL, metadata?: Record<string, any>): void {
    const startTime = Date.now()
    
    // Check cache size limit
    if (this.cacheStats.totalSize >= this.optimizationConfig.cache.maxSize * 1024 * 1024) {
      this.evictEntries()
    }

    // Serialize value if enabled
    let serializedValue = value
    let size = this.calculateSize(value)

    if (this.optimizationConfig.cache.enableSerialization) {
      try {
        serializedValue = JSON.stringify(value)
        size = serializedValue.length
      } catch (error) {
        console.error('Serialization error:', error)
      }
    }

    // Compress if enabled
    if (this.optimizationConfig.cache.enableCompression && size > 1024) {
      try {
        // In a real implementation, use compression library
        // serializedValue = compress(serializedValue)
        // size = serializedValue.length
      } catch (error) {
        console.error('Compression error:', error)
      }
    }

    const entry: CacheEntry<T> = {
      key,
      value: serializedValue,
      timestamp: new Date(),
      ttl,
      accessCount: 0,
      lastAccessed: new Date(),
      size,
      metadata
    }

    this.cache.set(key, entry)
    this.updateCacheStats('set', size, Date.now() - startTime)
  }

  /**
   * Get cache entry
   */
  get<T>(key: string): T | null {
    const startTime = Date.now()
    const entry = this.cache.get(key)

    if (!entry) {
      this.updateCacheStats('miss', 0, Date.now() - startTime)
      return null
    }

    // Check TTL
    if (Date.now() - entry.timestamp.getTime() > entry.ttl) {
      this.cache.delete(key)
      this.updateCacheStats('miss', 0, Date.now() - startTime)
      return null
    }

    // Update access statistics
    entry.accessCount++
    entry.lastAccessed = new Date()

    // Deserialize if needed
    let value = entry.value
    if (this.optimizationConfig.cache.enableSerialization && typeof value === 'string') {
      try {
        value = JSON.parse(value)
      } catch (error) {
        console.error('Deserialization error:', error)
      }
    }

    this.updateCacheStats('hit', 0, Date.now() - startTime)
    return value as T
  }

  /**
   * Delete cache entry
   */
  delete(key: string): boolean {
    const entry = this.cache.get(key)
    if (entry) {
      this.cache.delete(key)
      this.cacheStats.totalEntries--
      this.cacheStats.totalSize -= entry.size
      return true
    }
    return false
  }

  /**
   * Clear cache
   */
  clear(): void {
    this.cache.clear()
    this.cacheStats = this.initializeCacheStats()
  }

  /**
   * Cache eviction strategies
   */
  private evictEntries(): void {
    const strategy = this.optimizationConfig.cache.strategies[0] // Use first strategy
    const entriesToEvict = Math.ceil(this.cache.size * 0.1) // Evict 10% of entries

    switch (strategy) {
      case 'lru':
        this.evictLRU(entriesToEvict)
        break
      case 'lfu':
        this.evictLFU(entriesToEvict)
        break
      case 'fifo':
        this.evictFIFO(entriesToEvict)
        break
      case 'random':
        this.evictRandom(entriesToEvict)
        break
    }
  }

  private evictLRU(count: number): void {
    const entries = Array.from(this.cache.values())
      .sort((a, b) => a.lastAccessed.getTime() - b.lastAccessed.getTime())
      .slice(0, count)

    entries.forEach(entry => {
      this.cache.delete(entry.key)
      this.cacheStats.totalEntries--
      this.cacheStats.totalSize -= entry.size
      this.cacheStats.evictionCount++
    })
  }

  private evictLFU(count: number): void {
    const entries = Array.from(this.cache.values())
      .sort((a, b) => a.accessCount - b.accessCount)
      .slice(0, count)

    entries.forEach(entry => {
      this.cache.delete(entry.key)
      this.cacheStats.totalEntries--
      this.cacheStats.totalSize -= entry.size
      this.cacheStats.evictionCount++
    })
  }

  private evictFIFO(count: number): void {
    const entries = Array.from(this.cache.values())
      .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())
      .slice(0, count)

    entries.forEach(entry => {
      this.cache.delete(entry.key)
      this.cacheStats.totalEntries--
      this.cacheStats.totalSize -= entry.size
      this.cacheStats.evictionCount++
    })
  }

  private evictRandom(count: number): void {
    const entries = Array.from(this.cache.values())
    const shuffled = entries.sort(() => Math.random() - 0.5)
    const toEvict = shuffled.slice(0, count)

    toEvict.forEach(entry => {
      this.cache.delete(entry.key)
      this.cacheStats.totalEntries--
      this.cacheStats.totalSize -= entry.size
      this.cacheStats.evictionCount++
    })
  }

  /**
   * Cache cleanup
   */
  private cleanupCache(): void {
    const now = Date.now()
    const keysToDelete: string[] = []

    for (const [key, entry] of this.cache) {
      if (now - entry.timestamp.getTime() > entry.ttl) {
        keysToDelete.push(key)
      }
    }

    keysToDelete.forEach(key => {
      const entry = this.cache.get(key)!
      this.cache.delete(key)
      this.cacheStats.totalEntries--
      this.cacheStats.totalSize -= entry.size
    })

    if (keysToDelete.length > 0) {
      console.log(`Cache cleanup: removed ${keysToDelete.length} expired entries`)
    }
  }

  /**
   * Query optimization
   */

  /**
   * Optimize query
   */
  optimizeQuery(query: string, parameters: Record<string, any> = {}): QueryOptimization {
    const queryId = this.generateQueryId(query, parameters)
    
    // Check if optimization already exists
    const existingOptimizations = this.queryOptimizations.get(queryId) || []
    const appliedOptimization = existingOptimizations.find(opt => opt.applied)
    
    if (appliedOptimization) {
      return appliedOptimization
    }

    // Generate optimization
    const optimization = this.generateQueryOptimization(query, parameters)
    
    // Store optimization
    existingOptimizations.push(optimization)
    this.queryOptimizations.set(queryId, existingOptimizations)

    return optimization
  }

  /**
   * Generate query optimization
   */
  private generateQueryOptimization(query: string, parameters: Record<string, any>): QueryOptimization {
    const optimizations = this.analyzeQuery(query, parameters)
    const bestOptimization = optimizations.reduce((best, current) => 
      current.estimatedImprovement > best.estimatedImprovement ? current : best
    )

    return {
      id: this.generateOptimizationId(),
      originalQuery: query,
      optimizedQuery: bestOptimization.optimizedQuery,
      optimizationType: bestOptimization.optimizationType,
      estimatedImprovement: bestOptimization.estimatedImprovement,
      confidence: bestOptimization.confidence,
      timestamp: new Date(),
      applied: false
    }
  }

  /**
   * Analyze query and generate optimizations
   */
  private analyzeQuery(query: string, parameters: Record<string, any>): Array<{
    optimizedQuery: string
    optimizationType: QueryOptimization['optimizationType']
    estimatedImprovement: number
    confidence: number
  }> {
    const optimizations: Array<{
      optimizedQuery: string
      optimizationType: QueryOptimization['optimizationType']
      estimatedImprovement: number
      confidence: number
    }> = []

    // Index suggestion optimization
    if (this.containsFullScan(query)) {
      optimizations.push({
        optimizedQuery: this.addIndexHint(query),
        optimizationType: 'index_suggestion',
        estimatedImprovement: 0.8,
        confidence: 0.9
      })
    }

    // Query rewrite optimization
    if (this.containsInefficientJoin(query)) {
      optimizations.push({
        optimizedQuery: this.rewriteJoin(query),
        optimizationType: 'query_rewrite',
        estimatedImprovement: 0.6,
        confidence: 0.7
      })
    }

    // Join optimization
    if (this.containsMultipleJoins(query)) {
      optimizations.push({
        optimizedQuery: this.optimizeJoins(query),
        optimizationType: 'join_optimization',
        estimatedImprovement: 0.5,
        confidence: 0.6
      })
    }

    // Partition pruning
    if (this.containsDateFilter(query)) {
      optimizations.push({
        optimizedQuery: this.addPartitionPruning(query),
        optimizationType: 'partition_pruning',
        estimatedImprovement: 0.4,
        confidence: 0.8
      })
    }

    return optimizations
  }

  /**
   * Query analysis helper methods
   */
  private containsFullScan(query: string): boolean {
    return query.toLowerCase().includes('select *') && !query.toLowerCase().includes('where')
  }

  private containsInefficientJoin(query: string): boolean {
    return query.toLowerCase().includes('join') && query.toLowerCase().includes('select *')
  }

  private containsMultipleJoins(query: string): boolean {
    const joinCount = (query.toLowerCase().match(/join/g) || []).length
    return joinCount > 2
  }

  private containsDateFilter(query: string): boolean {
    return query.toLowerCase().includes('date') || query.toLowerCase().includes('created_at') || query.toLowerCase().includes('timestamp')
  }

  private addIndexHint(query: string): string {
    // Simplified index hint addition
    return query.replace(/select \*/i, 'SELECT /*+ INDEX */ *')
  }

  private rewriteJoin(query: string): string {
    // Simplified join rewrite
    return query.replace(/select \* from/i, 'SELECT specific_columns FROM')
  }

  private optimizeJoins(query: string): string {
    // Simplified join optimization
    return query.replace(/join/gi, '/*+ HASH_JOIN */ JOIN')
  }

  private addPartitionPruning(query: string): string {
    // Simplified partition pruning
    return query.replace(/where/i, 'WHERE /*+ PARTITION_PRUNING */')
  }

  /**
   * Execute query with optimization
   */
  async executeQuery<T>(query: string, parameters: Record<string, any> = {}): Promise<{ result: T; plan: QueryPlan }> {
    const startTime = Date.now()
    
    // Check cache first
    const cacheKey = this.generateQueryId(query, parameters)
    const cachedResult = this.get<{ result: T; plan: QueryPlan }>(cacheKey)
    
    if (cachedResult) {
      return cachedResult
    }

    // Optimize query
    const optimization = this.optimizeQuery(query, parameters)
    const optimizedQuery = optimization.applied ? optimization.optimizedQuery : query

    // Execute query (simulated)
    const result = await this.simulateQueryExecution<T>(optimizedQuery, parameters)
    
    // Create query plan
    const plan: QueryPlan = {
      id: this.generatePlanId(),
      query: optimizedQuery,
      parameters,
      executionTime: Date.now() - startTime,
      rowsReturned: this.estimateRowsReturned(query),
      bytesReturned: this.estimateBytesReturned(query),
      cacheHit: false,
      indexesUsed: this.estimateIndexesUsed(optimizedQuery),
      scanType: this.estimateScanType(optimizedQuery),
      cost: this.estimateQueryCost(optimizedQuery),
      timestamp: new Date()
    }

    // Store query plan
    const plans = this.queryPlans.get(query) || []
    plans.push(plan)
    this.queryPlans.set(query, plans)

    // Cache result
    const cacheEntry = { result, plan }
    this.set(cacheKey, cacheEntry, 300000) // 5 minute TTL

    return cacheEntry
  }

  /**
   * Simulate query execution
   */
  private async simulateQueryExecution<T>(query: string, parameters: Record<string, any>): Promise<T> {
    // Simulate database query execution
    await new Promise(resolve => setTimeout(resolve, Math.random() * 100))
    
    // Return mock result
    return {} as T
  }

  /**
   * Query estimation helper methods
   */
  private estimateRowsReturned(query: string): number {
    // Simplified row estimation
    if (query.toLowerCase().includes('limit')) {
      const limitMatch = query.match(/limit (\d+)/i)
      return limitMatch ? parseInt(limitMatch[1]) : 1000
    }
    return Math.floor(Math.random() * 10000) + 100
  }

  private estimateBytesReturned(query: string): number {
    const rows = this.estimateRowsReturned(query)
    return rows * 1024 // Assume 1KB per row
  }

  private estimateIndexesUsed(query: string): string[] {
    // Simplified index estimation
    const indexes: string[] = []
    
    if (query.toLowerCase().includes('where id')) {
      indexes.push('primary_key')
    }
    
    if (query.toLowerCase().includes('order by')) {
      indexes.push('sort_index')
    }
    
    if (query.toLowerCase().includes('join')) {
      indexes.push('join_index')
    }
    
    return indexes
  }

  private estimateScanType(query: string): QueryPlan['scanType'] {
    if (query.toLowerCase().includes('where') && this.estimateIndexesUsed(query).length > 0) {
      return 'index_scan'
    }
    
    if (query.toLowerCase().includes('where') && query.toLowerCase().includes('between')) {
      return 'range_scan'
    }
    
    return 'full_scan'
  }

  private estimateQueryCost(query: string): number {
    // Simplified cost estimation
    let cost = 1.0
    
    if (this.estimateScanType(query) === 'full_scan') {
      cost *= 10
    }
    
    if (query.toLowerCase().includes('join')) {
      cost *= 2
    }
    
    if (query.toLowerCase().includes('group by')) {
      cost *= 1.5
    }
    
    if (query.toLowerCase().includes('order by')) {
      cost *= 1.2
    }
    
    return cost
  }

  /**
   * Rate limiting
   */

  /**
   * Check rate limit
   */
  checkRateLimit(identifier: string, limit: number, window: number): boolean {
    const now = new Date()
    const record = this.rateLimiters.get(identifier)
    
    if (!record || now > record.resetTime) {
      // Reset rate limit
      this.rateLimiters.set(identifier, {
        count: 1,
        resetTime: new Date(now.getTime() + window)
      })
      return true
    }
    
    if (record.count >= limit) {
      return false
    }
    
    record.count++
    return true
  }

  /**
   * Cleanup rate limiters
   */
  private cleanupRateLimiters(): void {
    const now = new Date()
    const keysToDelete: string[] = []
    
    for (const [key, record] of this.rateLimiters) {
      if (now > record.resetTime) {
        keysToDelete.push(key)
      }
    }
    
    keysToDelete.forEach(key => {
      this.rateLimiters.delete(key)
    })
  }

  /**
   * Performance monitoring
   */

  /**
   * Collect performance metrics
   */
  private collectMetrics(): void {
    const metrics: PerformanceMetrics = {
      timestamp: new Date(),
      cpu: this.collectCPUMetrics(),
      memory: this.collectMemoryMetrics(),
      database: this.collectDatabaseMetrics(),
      network: this.collectNetworkMetrics(),
      cache: this.collectCacheMetrics(),
      api: this.collectAPIMetrics()
    }

    this.performanceMetrics.push(metrics)

    // Keep only last 1000 metrics
    if (this.performanceMetrics.length > 1000) {
      this.performanceMetrics = this.performanceMetrics.slice(-1000)
    }

    // Check alert thresholds
    this.checkAlertThresholds(metrics)

    // Emit metrics event
    this.emit('metricsUpdate', metrics)
  }

  /**
   * Collect CPU metrics
   */
  private collectCPUMetrics(): PerformanceMetrics['cpu'] {
    // Simulate CPU metrics collection
    return {
      usage: Math.random() * 100,
      loadAverage: Math.random() * 4,
      cores: 8
    }
  }

  /**
   * Collect memory metrics
   */
  private collectMemoryMetrics(): PerformanceMetrics['memory'] {
    // Simulate memory metrics collection
    const total = 16 * 1024 * 1024 * 1024 // 16GB
    const used = total * (0.3 + Math.random() * 0.4)
    const cache = this.cacheStats.totalSize
    
    return {
      total,
      used,
      free: total - used,
      cache,
      buffer: Math.random() * 100 * 1024 * 1024
    }
  }

  /**
   * Collect database metrics
   */
  private collectDatabaseMetrics(): PerformanceMetrics['database'] {
    // Simulate database metrics collection
    return {
      connections: Math.floor(Math.random() * 100),
      activeQueries: Math.floor(Math.random() * 50),
      slowQueries: Math.floor(Math.random() * 5),
      averageQueryTime: Math.random() * 100
    }
  }

  /**
   * Collect network metrics
   */
  private collectNetworkMetrics(): PerformanceMetrics['network'] {
    // Simulate network metrics collection
    return {
      latency: Math.random() * 100,
      throughput: Math.random() * 1000,
      errorRate: Math.random() * 0.05
    }
  }

  /**
   * Collect cache metrics
   */
  private collectCacheMetrics(): PerformanceMetrics['cache'] {
    const totalRequests = this.cacheStats.hitCount + this.cacheStats.missCount
    
    return {
      hitRate: totalRequests > 0 ? this.cacheStats.hitCount / totalRequests : 0,
      missRate: totalRequests > 0 ? this.cacheStats.missCount / totalRequests : 0,
      evictionRate: this.cacheStats.evictionCount,
      averageSize: this.cacheStats.totalEntries > 0 ? this.cacheStats.totalSize / this.cacheStats.totalEntries : 0
    }
  }

  /**
   * Collect API metrics
   */
  private collectAPIMetrics(): PerformanceMetrics['api'] {
    // Simulate API metrics collection
    return {
      requestsPerSecond: Math.random() * 1000,
      averageResponseTime: Math.random() * 200,
      errorRate: Math.random() * 0.02,
      p95ResponseTime: Math.random() * 500,
      p99ResponseTime: Math.random() * 1000
    }
  }

  /**
   * Check alert thresholds
   */
  private checkAlertThresholds(metrics: PerformanceMetrics): void {
    const thresholds = this.optimizationConfig.monitoring.alertThresholds
    
    if (metrics.cpu.usage > thresholds.cpu) {
      this.emit('alert', {
        type: 'cpu',
        message: `CPU usage ${metrics.cpu.usage.toFixed(1)}% exceeds threshold ${thresholds.cpu}%`,
        severity: 'warning',
        timestamp: metrics.timestamp
      })
    }
    
    if (metrics.memory.used / metrics.memory.total > thresholds.memory / 100) {
      this.emit('alert', {
        type: 'memory',
        message: `Memory usage ${((metrics.memory.used / metrics.memory.total) * 100).toFixed(1)}% exceeds threshold ${thresholds.memory}%`,
        severity: 'warning',
        timestamp: metrics.timestamp
      })
    }
    
    if (metrics.api.averageResponseTime > thresholds.responseTime) {
      this.emit('alert', {
        type: 'response_time',
        message: `Average response time ${metrics.api.averageResponseTime.toFixed(1)}ms exceeds threshold ${thresholds.responseTime}ms`,
        severity: 'warning',
        timestamp: metrics.timestamp
      })
    }
    
    if (metrics.api.errorRate > thresholds.errorRate) {
      this.emit('alert', {
        type: 'error_rate',
        message: `Error rate ${(metrics.api.errorRate * 100).toFixed(2)}% exceeds threshold ${(thresholds.errorRate * 100).toFixed(2)}%`,
        severity: 'critical',
        timestamp: metrics.timestamp
      })
    }
  }

  /**
   * Utility methods
   */
  private calculateSize(value: any): number {
    // Simplified size calculation
    return JSON.stringify(value).length * 2 // Rough estimate
  }

  private updateCacheStats(operation: 'hit' | 'miss' | 'set', size: number, accessTime: number): void {
    if (operation === 'hit') {
      this.cacheStats.hitCount++
    } else if (operation === 'miss') {
      this.cacheStats.missCount++
    } else if (operation === 'set') {
      this.cacheStats.totalEntries++
      this.cacheStats.totalSize += size
    }

    // Update hit rate
    const totalRequests = this.cacheStats.hitCount + this.cacheStats.missCount
    this.cacheStats.hitRate = totalRequests > 0 ? this.cacheStats.hitCount / totalRequests : 0

    // Update average access time
    const totalTime = this.cacheStats.averageAccessTime * (this.cacheStats.hitCount + this.cacheStats.missCount - 1) + accessTime
    this.cacheStats.averageAccessTime = totalTime / (this.cacheStats.hitCount + this.cacheStats.missCount)

    // Update memory usage
    this.cacheStats.memoryUsage = this.cacheStats.totalSize
  }

  private generateQueryId(query: string, parameters: Record<string, any>): string {
    const paramString = JSON.stringify(parameters)
    return `query_${Buffer.from(query + paramString).toString('base64').slice(0, 32)}`
  }

  private generateOptimizationId(): string {
    return `opt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  private generatePlanId(): string {
    return `plan_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  /**
   * Public methods
   */

  /**
   * Get cache statistics
   */
  getCacheStats(): CacheStats {
    return { ...this.cacheStats }
  }

  /**
   * Get query plans
   */
  getQueryPlans(query?: string): QueryPlan[] {
    if (query) {
      return this.queryPlans.get(query) || []
    }
    
    const allPlans: QueryPlan[] = []
    for (const plans of this.queryPlans.values()) {
      allPlans.push(...plans)
    }
    return allPlans
  }

  /**
   * Get performance metrics
   */
  getPerformanceMetrics(limit: number = 100): PerformanceMetrics[] {
    return this.performanceMetrics.slice(-limit)
  }

  /**
   * Get query optimizations
   */
  getQueryOptimizations(query?: string): QueryOptimization[] {
    if (query) {
      return this.queryOptimizations.get(this.generateQueryId(query, {})) || []
    }
    
    const allOptimizations: QueryOptimization[] = []
    for (const optimizations of this.queryOptimizations.values()) {
      allOptimizations.push(...optimizations)
    }
    return allOptimizations
  }

  /**
   * Apply query optimization
   */
  applyQueryOptimization(optimizationId: string): boolean {
    for (const [queryId, optimizations] of this.queryOptimizations) {
      const optimization = optimizations.find(opt => opt.id === optimizationId)
      if (optimization) {
        optimization.applied = true
        return true
      }
    }
    return false
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<OptimizationConfig>): void {
    this.optimizationConfig = { ...this.optimizationConfig, ...newConfig }
    
    // Restart intervals if needed
    this.stop()
    this.startOptimization()
  }

  /**
   * Stop optimization
   */
  stop(): void {
    this.isRunning = false
    
    // Clear all intervals
    for (const interval of this.intervals.values()) {
      clearInterval(interval)
    }
    this.intervals.clear()

    console.log('Performance optimization stopped')
  }

  /**
   * Start optimization
   */
  start(): void {
    if (!this.isRunning) {
      this.startOptimization()
    }
  }
}

// Factory function to create performance optimizer
export function createPerformanceOptimizer(config: OptimizationConfig): PerformanceOptimizer {
  return new PerformanceOptimizer(config)
}