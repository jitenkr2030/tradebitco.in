import { StrategyFactory } from './index'
import { BotContext, MarketData } from '../types'

// Mock market data for testing
const mockMarketData: MarketData[] = Array.from({ length: 100 }, (_, i) => ({
  symbol: 'BTCUSDT',
  timestamp: Date.now() - (100 - i) * 60000, // 1 minute intervals
  open: 45000 + Math.random() * 1000,
  high: 45100 + Math.random() * 1000,
  low: 44900 + Math.random() * 1000,
  close: 45000 + Math.random() * 1000,
  volume: 1000000 + Math.random() * 500000
}))

// Mock bot context for testing
const mockBotContext: BotContext = {
  bot: {
    id: 'test-bot',
    name: 'Test Bot',
    description: 'Test bot for strategy validation',
    type: 'GRID_TRADING' as any,
    strategy: {
      type: 'grid',
      parameters: {
        upperPrice: 50000,
        lowerPrice: 40000,
        gridLevels: 10,
        orderAmount: 0.1
      }
    },
    market: {
      symbol: 'BTCUSDT',
      exchangeAccountId: 'test-exchange'
    },
    risk: {
      maxPositionSize: 1,
      maxDailyLoss: 100,
      stopLoss: 2,
      takeProfit: 4,
      maxLeverage: 1,
      riskPerTrade: 0.02
    },
    execution: {
      orderType: 'LIMIT' as any,
      timeInForce: 'GTC',
      slippageTolerance: 0.01,
      retryAttempts: 3,
      cooldownPeriod: 5000
    },
    status: 'STOPPED' as any,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  marketData: mockMarketData,
  currentPrice: 45000,
  balance: {
    USDT: 10000,
    BTC: 0.5
  },
  positions: {
    BTC: 0.5
  },
  orders: [],
  trades: [],
  timestamp: Date.now()
}

// Test configuration for each strategy type
const strategyConfigs = [
  {
    type: 'grid',
    name: 'Grid Trading',
    config: {
      upperPrice: 50000,
      lowerPrice: 40000,
      gridLevels: 10,
      orderAmount: 0.1,
      rebalanceThreshold: 0.05
    }
  },
  {
    type: 'dca',
    name: 'Dollar Cost Averaging',
    config: {
      totalAmount: 10000,
      targetPrice: 45000,
      orderCount: 20,
      priceDeviation: 0.1,
      maxOrders: 20
    }
  },
  {
    type: 'trend-following',
    name: 'Trend Following',
    config: {
      fastPeriod: 12,
      slowPeriod: 26,
      signalPeriod: 9,
      riskPerTrade: 0.02,
      stopLoss: 2,
      takeProfit: 4
    }
  },
  {
    type: 'mean-reversion',
    name: 'Mean Reversion',
    config: {
      period: 20,
      standardDeviations: 2,
      entryThreshold: 1.5,
      exitThreshold: 0.5,
      riskPerTrade: 0.02
    }
  },
  {
    type: 'arbitrage',
    name: 'Arbitrage',
    config: {
      exchanges: ['binance', 'coinbase'],
      minProfit: 0.1,
      maxSlippage: 0.1,
      orderAmount: 0.1
    }
  },
  {
    type: 'market-making',
    name: 'Market Making',
    config: {
      spreadPercent: 0.1,
      orderSize: 0.1,
      maxOrders: 5,
      inventoryTarget: 0.5,
      riskLimit: 0.1
    }
  },
  {
    type: 'sentiment-based',
    name: 'Sentiment Based',
    config: {
      newsWeight: 0.25,
      socialWeight: 0.25,
      onchainWeight: 0.25,
      technicalWeight: 0.25,
      sentimentThreshold: 0.3,
      confidenceThreshold: 0.7,
      riskPerTrade: 0.02
    }
  },
  {
    type: 'ml-prediction',
    name: 'ML Prediction',
    config: {
      modelType: 'LSTM',
      predictionHorizon: 60,
      confidenceThreshold: 0.7,
      featureWindow: 120,
      riskPerTrade: 0.02,
      minAccuracy: 0.7
    }
  }
]

export class StrategyTester {
  static async testAllStrategies(): Promise<{
    passed: number
    failed: number
    results: Array<{
    strategyType: string
    strategyName: string
    status: 'PASS' | 'FAIL'
    error?: string
    executionTime: number
  }>
  }> {
    console.log('🚀 Starting strategy validation tests...')
    
    const results: Array<{
      strategyType: string
      strategyName: string
      status: 'PASS' | 'FAIL'
      error?: string
      executionTime: number
    }> = []
    let passed = 0
    let failed = 0
    
    for (const strategyTest of strategyConfigs) {
      const startTime = Date.now()
      
      try {
        console.log(`\n📊 Testing ${strategyTest.name} strategy (${strategyTest.type})...`)
        
        // Test strategy creation
        const strategy = await StrategyFactory.createStrategy(strategyTest.type)
        
        if (!strategy) {
          throw new Error('Strategy factory returned null')
        }
        
        // Test strategy initialization
        const botStrategy = {
          type: strategyTest.type,
          parameters: strategyTest.config
        }
        
        await strategy.initialize(botStrategy)
        
        // Test strategy execution
        const context = {
          ...mockBotContext,
          bot: {
            ...mockBotContext.bot,
            strategy: botStrategy
          }
        }
        
        const signal = await strategy.execute(context)
        
        // Validate signal structure
        if (!signal.type || !['BUY', 'SELL', 'HOLD'].includes(signal.type)) {
          throw new Error(`Invalid signal type: ${signal.type}`)
        }
        
        if (typeof signal.strength !== 'number' || signal.strength < 0 || signal.strength > 1) {
          throw new Error(`Invalid signal strength: ${signal.strength}`)
        }
        
        if (typeof signal.confidence !== 'number' || signal.confidence < 0 || signal.confidence > 1) {
          throw new Error(`Invalid signal confidence: ${signal.confidence}`)
        }
        
        if (!signal.reason || typeof signal.reason !== 'string') {
          throw new Error('Invalid signal reason')
        }
        
        // Test strategy cleanup
        await strategy.cleanup()
        
        const executionTime = Date.now() - startTime
        
        results.push({
          strategyType: strategyTest.type,
          strategyName: strategyTest.name,
          status: 'PASS',
          executionTime
        })
        
        passed++
        console.log(`✅ ${strategyTest.name} strategy - PASS (${executionTime}ms)`)
        
      } catch (error) {
        const executionTime = Date.now() - startTime
        
        results.push({
          strategyType: strategyTest.type,
          strategyName: strategyTest.name,
          status: 'FAIL',
          error: (error as Error).message,
          executionTime
        })
        
        failed++
        console.log(`❌ ${strategyTest.name} strategy - FAIL (${executionTime}ms): ${(error as Error).message}`)
      }
    }
    
    console.log(`\n📈 Test Results:`)
    console.log(`✅ Passed: ${passed}`)
    console.log(`❌ Failed: ${failed}`)
    console.log(`📊 Success Rate: ${((passed / (passed + failed)) * 100).toFixed(1)}%`)
    
    return {
      passed,
      failed,
      results
    }
  }
  
  static async testStrategyFactory(): Promise<boolean> {
    console.log('\n🏭 Testing Strategy Factory...')
    
    try {
      // Test available strategies
      const availableStrategies = StrategyFactory.getAvailableStrategies()
      console.log(`Available strategies: ${availableStrategies.join(', ')}`)
      
      if (availableStrategies.length !== 8) {
        throw new Error(`Expected 8 strategies, got ${availableStrategies.length}`)
      }
      
      // Test strategy descriptions
      for (const strategyType of availableStrategies) {
        const description = StrategyFactory.getStrategyDescription(strategyType)
        if (!description || typeof description !== 'string') {
          throw new Error(`Invalid description for strategy: ${strategyType}`)
        }
        console.log(`  ${strategyType}: ${description}`)
      }
      
      // Test strategy configurations
      for (const strategyType of availableStrategies) {
        const config = StrategyFactory.getStrategyConfig(strategyType)
        if (!config || typeof config !== 'object') {
          throw new Error(`Invalid config for strategy: ${strategyType}`)
        }
      }
      
      console.log('✅ Strategy Factory - PASS')
      return true
      
    } catch (error) {
      console.log(`❌ Strategy Factory - FAIL: ${(error as Error).message}`)
      return false
    }
  }
  
  static async runComprehensiveTests(): Promise<void> {
    console.log('🧪 Running comprehensive strategy tests...\n')
    
    // Test strategy factory
    const factoryPass = await this.testStrategyFactory()
    
    // Test all strategies
    const strategyResults = await this.testAllStrategies()
    
    // Summary
    const totalTests = 1 + strategyResults.results.length
    const passedTests = (factoryPass ? 1 : 0) + strategyResults.passed
    const failedTests = (factoryPass ? 0 : 1) + strategyResults.failed
    
    console.log('\n🎯 Comprehensive Test Summary:')
    console.log(`Total Tests: ${totalTests}`)
    console.log(`Passed: ${passedTests}`)
    console.log(`Failed: ${failedTests}`)
    console.log(`Success Rate: ${((passedTests / totalTests) * 100).toFixed(1)}%`)
    
    if (failedTests === 0) {
      console.log('\n🎉 All tests passed! All trading strategies are properly implemented.')
    } else {
      console.log('\n⚠️  Some tests failed. Please review the implementation.')
      
      // Log failed tests
      strategyResults.results
        .filter(result => result.status === 'FAIL')
        .forEach(result => {
          console.log(`  ❌ ${result.strategyName}: ${result.error}`)
        })
    }
  }
}

// Export for direct testing
export { mockMarketData, mockBotContext, strategyConfigs }

// Auto-run tests if this file is executed directly
if (require.main === module) {
  StrategyTester.runComprehensiveTests()
    .then(() => {
      console.log('\n🏁 Strategy testing completed.')
      process.exit(0)
    })
    .catch((error) => {
      console.error('\n💥 Strategy testing failed:', error)
      process.exit(1)
    })
}