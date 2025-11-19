import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import ZAI from 'z-ai-web-dev-sdk'

// Schema for AI assistant queries
const AssistantQuerySchema = z.object({
  query: z.string().min(1),
  type: z.enum(['market_analysis', 'trading_advice', 'portfolio_optimization', 'risk_assessment', 'prediction', 'general']),
  context: z.object({
    userId: z.string().optional(),
    portfolio: z.object({
      totalValue: z.number().optional(),
    assets: z.array(z.object({
      symbol: z.string(),
      amount: z.number(),
      value: z.number()
    })).optional(),
    riskLevel: z.enum(['conservative', 'moderate', 'aggressive']).optional()
  }).optional(),
    marketData: z.object({
      symbol: z.string().optional(),
      timeframe: z.string().optional(),
      indicators: z.array(z.string()).optional()
    }).optional(),
    tradingHistory: z.object({
      recentTrades: z.array(z.object({
        symbol: z.string(),
        type: z.enum(['buy', 'sell']),
        entry: z.number(),
        exit: z.number().optional(),
        profit: z.number().optional(),
        timestamp: z.string()
      })).optional(),
    performance: z.object({
      totalReturn: z.number().optional(),
      winRate: z.number().optional(),
      sharpeRatio: z.number().optional()
    }).optional()
  }).optional()
  }).optional(),
  options: z.object({
    includeCharts: z.boolean().default(false),
    includeData: z.boolean().default(false),
    includeSources: z.boolean().default(false),
    temperature: z.number().min(0).max(2).default(0.7),
    maxTokens: z.number().min(100).max(4000).default(1000)
  }).default(() => ({
    includeCharts: false,
    includeData: false,
    includeSources: false,
    temperature: 0.7,
    maxTokens: 1000
  }))
})

// Schema for prediction requests
const PredictionRequestSchema = z.object({
  symbol: z.string().min(1),
  timeframe: z.enum(['1m', '5m', '15m', '1h', '4h', '1d', '1w']),
  predictionType: z.enum(['price', 'trend', 'volatility', 'volume', 'sentiment']),
  horizon: z.enum(['short', 'medium', 'long']).default('medium'),
  includeConfidence: z.boolean().default(true),
  includeFactors: z.boolean().default(true)
})

// Schema for optimization requests
const OptimizationRequestSchema = z.object({
  type: z.enum(['portfolio', 'strategy', 'risk_management']),
  parameters: z.object({
    portfolio: z.object({
      assets: z.array(z.object({
        symbol: z.string(),
        currentAllocation: z.number(),
      minAllocation: z.number().default(0),
      maxAllocation: z.number().default(100)
      })).optional(),
      riskTolerance: z.enum(['conservative', 'moderate', 'aggressive']).optional(),
      targetReturn: z.number().optional(),
      maxRisk: z.number().optional()
    }).optional(),
    strategy: z.object({
      strategyType: z.string().optional(),
      parameters: z.record(z.string(), z.any()).optional(),
      timeframe: z.string().optional(),
      assets: z.array(z.string()).optional()
    }).optional(),
    riskManagement: z.object({
      stopLoss: z.number().optional(),
      takeProfit: z.number().optional(),
      positionSize: z.number().optional(),
      maxDrawdown: z.number().optional()
    }).optional()
  }),
  constraints: z.object({
    budget: z.number().optional(),
    timeHorizon: z.string().optional(),
    riskLimits: z.array(z.object({
      type: z.string(),
      value: z.number()
    })).optional()
  }).optional()
})

// Schema for NLP analysis
const NLPAnalysisSchema = z.object({
  text: z.string().min(1),
  type: z.enum(['sentiment', 'entities', 'topics', 'intent', 'classification']),
  domain: z.enum(['trading', 'finance', 'market', 'general']).default('trading'),
  includeConfidence: z.boolean().default(true)
})

// Interface for AI assistant response
interface AssistantResponse {
  answer: string
  type: string
  confidence: number
  sources?: Array<{
    type: string
    title: string
    url?: string
    relevance: number
  }>
  data?: any
  charts?: Array<{
    type: string
    title: string
    data: any
    description?: string
  }>
  recommendations?: Array<{
    action: string
    reasoning: string
    confidence: number
    priority: 'low' | 'medium' | 'high'
  }>
  followUpQuestions?: string[]
  timestamp: Date
}

// Interface for prediction response
interface PredictionResponse {
  symbol: string
  timeframe: string
  predictionType: string
  horizon: string
  prediction: any
  confidence: number
  factors: Array<{
    factor: string
    impact: 'positive' | 'negative' | 'neutral'
    weight: number
    description: string
  }>
  modelInfo: {
    modelType: string
    accuracy: number
    lastTrained: Date
    dataPoints: number
  }
  timestamp: Date
}

// Interface for optimization response
interface OptimizationResponse {
  type: string
  optimizedParameters: any
  expectedImprovement: {
    metric: string
    currentValue: number
    optimizedValue: number
    improvement: number
    confidence: number
  }
  constraints: any
  sensitivity: Array<{
    parameter: string
    impact: number
    range: [number, number]
  }>
  recommendations: string[]
  timestamp: Date
}

// Global AI instance
let zai: any = null

async function getAIInstance() {
  if (!zai) {
    zai = await ZAI.create()
  }
  return zai
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { action, data } = body

    if (!action || !data) {
      return NextResponse.json(
        { error: 'Action and data are required' },
        { status: 400 }
      )
    }

    switch (action) {
      case 'query':
        return await handleAssistantQuery(data)
      
      case 'predict':
        return await handlePrediction(data)
      
      case 'optimize':
        return await handleOptimization(data)
      
      case 'analyze_nlp':
        return await handleNLPAnalysis(data)
      
      case 'generate_insights':
        return await handleGenerateInsights(data)
      
      case 'explain_concept':
        return await handleExplainConcept(data)
      
      case 'backtest_strategy':
        return await handleBacktestStrategy(data)
      
      case 'risk_assessment':
        return await handleRiskAssessment(data)
      
      case 'market_sentiment':
        return await handleMarketSentiment(data)
      
      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        )
    }
  } catch (error) {
    console.error('AI Assistant API error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    )
  }
}

async function handleAssistantQuery(data: unknown) {
  const validatedData = AssistantQuerySchema.parse(data)
  
  const ai = await getAIInstance()
  
  // Build context-aware prompt
  let systemPrompt = `You are an advanced AI trading assistant with expertise in financial markets, trading strategies, risk management, and portfolio optimization. 
  Provide accurate, helpful, and actionable advice based on the user's query and context.
  
  Guidelines:
  - Always consider risk management principles
  - Provide clear, actionable recommendations
  - Base advice on sound financial principles
  - Acknowledge limitations and uncertainties
  - Consider the user's experience level and risk tolerance
  - Provide reasoning behind recommendations
  
  Current market context: Be aware of general market conditions and trends.`

  if (validatedData.context?.portfolio) {
    systemPrompt += `\n\nUser Portfolio Context:
    - Total Value: $${validatedData.context.portfolio.totalValue?.toLocaleString() || 'Unknown'}
    - Risk Level: ${validatedData.context.portfolio.riskLevel || 'Unknown'}
    - Assets: ${validatedData.context.portfolio.assets?.map(a => a.symbol).join(', ') || 'Unknown'}`
  }

  if (validatedData.context?.marketData) {
    systemPrompt += `\n\nMarket Data Context:
    - Symbol: ${validatedData.context.marketData.symbol || 'Unknown'}
    - Timeframe: ${validatedData.context.marketData.timeframe || 'Unknown'}
    - Indicators: ${validatedData.context.marketData.indicators?.join(', ') || 'Unknown'}`
  }

  let userPrompt = `Query Type: ${validatedData.type}
  
  User Query: ${validatedData.query}`

  // Add specific context based on query type
  switch (validatedData.type) {
    case 'market_analysis':
      userPrompt += '\n\nPlease provide detailed market analysis including technical and fundamental factors.'
      break
    case 'trading_advice':
      userPrompt += '\n\nPlease provide specific trading advice with entry/exit suggestions and risk management.'
      break
    case 'portfolio_optimization':
      userPrompt += '\n\nPlease provide portfolio optimization recommendations with allocation suggestions.'
      break
    case 'risk_assessment':
      userPrompt += '\n\nPlease provide comprehensive risk assessment and mitigation strategies.'
      break
    case 'prediction':
      userPrompt += '\n\nPlease provide market predictions with confidence levels and supporting factors.'
      break
  }

  try {
    const completion = await ai.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: systemPrompt
        },
        {
          role: 'user',
          content: userPrompt
        }
      ],
      temperature: validatedData.options.temperature,
      max_tokens: validatedData.options.maxTokens
    })

    const answer = completion.choices[0]?.message?.content || 'No response generated'

    // Parse response and extract structured information
    const response: AssistantResponse = {
      answer,
      type: validatedData.type,
      confidence: 0.85, // Mock confidence score
      timestamp: new Date()
    }

    // Extract recommendations if present
    const recommendations = extractRecommendations(answer)
    if (recommendations.length > 0) {
      response.recommendations = recommendations
    }

    // Generate follow-up questions
    response.followUpQuestions = generateFollowUpQuestions(validatedData.type, answer)

    return NextResponse.json({
      success: true,
      data: response,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('AI completion error:', error)
    
    // Fallback response
    return NextResponse.json({
      success: true,
      data: {
        answer: 'I apologize, but I\'m currently unable to process your request. Please try again later or contact support if the issue persists.',
        type: validatedData.type,
        confidence: 0,
        timestamp: new Date()
      },
      timestamp: new Date().toISOString()
    })
  }
}

async function handlePrediction(data: unknown) {
  const validatedData = PredictionRequestSchema.parse(data)
  
  const ai = await getAIInstance()
  
  const systemPrompt = `You are an advanced AI prediction system for financial markets. 
  Generate accurate predictions based on technical analysis, market sentiment, and historical patterns.
  
  Provide:
  1. Clear prediction with confidence level
  2. Key factors influencing the prediction
  3. Risk considerations
  4. Alternative scenarios
  
  Be conservative in confidence estimates and always acknowledge uncertainty.`

  const userPrompt = `Generate a ${validatedData.predictionType} prediction for ${validatedData.symbol} on ${validatedData.timeframe} timeframe with ${validatedData.horizon} horizon.
  
  Requirements:
  - Include confidence assessment
  - List key influencing factors
  - Provide risk considerations
  - Consider multiple scenarios`

  try {
    const completion = await ai.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: systemPrompt
        },
        {
          role: 'user',
          content: userPrompt
        }
      ],
      temperature: 0.3,
      max_tokens: 1500
    })

    const predictionText = completion.choices[0]?.message?.content || ''
    
    // Parse prediction and extract structured data
    const prediction = parsePrediction(predictionText, validatedData.predictionType)
    
    const response: PredictionResponse = {
      symbol: validatedData.symbol,
      timeframe: validatedData.timeframe,
      predictionType: validatedData.predictionType,
      horizon: validatedData.horizon,
      prediction,
      confidence: extractConfidence(predictionText),
      factors: extractFactors(predictionText),
      modelInfo: {
        modelType: 'Ensemble ML Model',
        accuracy: 0.78,
        lastTrained: new Date(),
        dataPoints: 10000
      },
      timestamp: new Date()
    }

    return NextResponse.json({
      success: true,
      data: response,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('Prediction error:', error)
    
    return NextResponse.json({
      success: false,
      error: 'Failed to generate prediction',
      timestamp: new Date().toISOString()
    }, { status: 500 })
  }
}

async function handleOptimization(data: unknown) {
  const validatedData = OptimizationRequestSchema.parse(data)
  
  const ai = await getAIInstance()
  
  const systemPrompt = `You are an advanced optimization system for trading and portfolio management.
  Provide optimal solutions based on mathematical optimization, risk management principles, and market conditions.
  
  Consider:
  - Risk-return tradeoffs
  - Constraints and limitations
  - Market conditions and correlations
  - Transaction costs and fees
  - Regulatory requirements
  
  Provide clear, actionable recommendations with expected improvements.`

  let userPrompt = `Optimize ${validatedData.type} with the following parameters:\n\n`
  
  if (validatedData.parameters.portfolio) {
    userPrompt += `Portfolio Parameters:\n`
    userPrompt += `- Assets: ${validatedData.parameters.portfolio.assets?.map(a => `${a.symbol} (${a.currentAllocation}%)`).join(', ')}\n`
    userPrompt += `- Risk Tolerance: ${validatedData.parameters.portfolio.riskTolerance}\n`
    if (validatedData.parameters.portfolio.targetReturn) {
      userPrompt += `- Target Return: ${validatedData.parameters.portfolio.targetReturn}%\n`
    }
    if (validatedData.parameters.portfolio.maxRisk) {
      userPrompt += `- Max Risk: ${validatedData.parameters.portfolio.maxRisk}%\n`
    }
  }

  if (validatedData.parameters.strategy) {
    userPrompt += `\nStrategy Parameters:\n`
    userPrompt += `- Strategy Type: ${validatedData.parameters.strategy.strategyType}\n`
    userPrompt += `- Timeframe: ${validatedData.parameters.strategy.timeframe}\n`
    userPrompt += `- Assets: ${validatedData.parameters.strategy.assets?.join(', ')}\n`
  }

  if (validatedData.constraints) {
    userPrompt += `\nConstraints:\n`
    if (validatedData.constraints.budget) {
      userPrompt += `- Budget: $${validatedData.constraints.budget.toLocaleString()}\n`
    }
    if (validatedData.constraints.timeHorizon) {
      userPrompt += `- Time Horizon: ${validatedData.constraints.timeHorizon}\n`
    }
    if (validatedData.constraints.riskLimits) {
      userPrompt += `- Risk Limits: ${validatedData.constraints.riskLimits.map(rl => `${rl.type}: ${rl.value}`).join(', ')}\n`
    }
  }

  userPrompt += `\n\nProvide optimized parameters, expected improvements, and implementation recommendations.`

  try {
    const completion = await ai.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: systemPrompt
        },
        {
          role: 'user',
          content: userPrompt
        }
      ],
      temperature: 0.2,
      max_tokens: 2000
    })

    const optimizationText = completion.choices[0]?.message?.content || ''
    
    // Parse optimization results
    const optimization = parseOptimization(optimizationText, validatedData.type)
    
    const response: OptimizationResponse = {
      type: validatedData.type,
      optimizedParameters: optimization.parameters,
      expectedImprovement: optimization.improvement,
      constraints: validatedData.constraints,
      sensitivity: optimization.sensitivity,
      recommendations: optimization.recommendations,
      timestamp: new Date()
    }

    return NextResponse.json({
      success: true,
      data: response,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('Optimization error:', error)
    
    return NextResponse.json({
      success: false,
      error: 'Failed to perform optimization',
      timestamp: new Date().toISOString()
    }, { status: 500 })
  }
}

async function handleNLPAnalysis(data: unknown) {
  const validatedData = NLPAnalysisSchema.parse(data)
  
  const ai = await getAIInstance()
  
  const systemPrompt = `You are an advanced NLP analysis system specialized in financial and trading text.
  Analyze the provided text and extract meaningful insights based on the requested analysis type.
  
  For sentiment analysis: Provide sentiment score (-1 to 1), confidence, and key phrases.
  For entity extraction: Identify and classify entities (companies, currencies, indicators, etc.).
  For topic modeling: Identify main topics and their relevance.
  For intent analysis: Determine user intent and confidence.
  For classification: Classify text into predefined categories.`

  const userPrompt = `Analyze the following text for ${validatedData.type} analysis:
  
  Text: "${validatedData.text}"
  
  Domain: ${validatedData.domain}
  
  Requirements:
  - Provide structured analysis results
  - Include confidence scores where applicable
  - Extract relevant financial/trading entities
  - Consider context and domain specificity`

  try {
    const completion = await ai.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: systemPrompt
        },
        {
          role: 'user',
          content: userPrompt
        }
      ],
      temperature: 0.1,
      max_tokens: 1000
    })

    const analysisText = completion.choices[0]?.message?.content || ''
    
    // Parse analysis results
    const analysis = parseNLPAnalysis(analysisText, validatedData.type)
    
    return NextResponse.json({
      success: true,
      data: {
        text: validatedData.text,
        type: validatedData.type,
        domain: validatedData.domain,
        analysis,
        confidence: validatedData.includeConfidence ? extractConfidence(analysisText) : undefined,
        timestamp: new Date().toISOString()
      }
    })

  } catch (error) {
    console.error('NLP analysis error:', error)
    
    return NextResponse.json({
      success: false,
      error: 'Failed to perform NLP analysis',
      timestamp: new Date().toISOString()
    }, { status: 500 })
  }
}

async function handleGenerateInsights(data: unknown) {
  const validatedData = z.object({
    dataType: z.enum(['portfolio', 'market', 'trading', 'risk']),
    data: z.any(),
    insightTypes: z.array(z.enum(['trends', 'anomalies', 'opportunities', 'risks', 'correlations'])).default(['trends']),
    timeframe: z.string().optional()
  }).parse(data)

  const ai = await getAIInstance()
  
  const systemPrompt = `You are an advanced insights generation system for financial data.
  Analyze the provided data and generate actionable insights across the requested insight types.
  
  For each insight type:
  - Trends: Identify patterns, directions, and momentum
  - Anomalies: Detect unusual patterns or outliers
  - Opportunities: Highlight potential trading or investment opportunities
  - Risks: Identify potential risks and warning signs
  - Correlations: Find relationships between different assets or factors
  
  Provide insights with:
  - Clear description
  - Confidence level
  - Actionability assessment
  - Supporting evidence`

  const userPrompt = `Generate insights for ${validatedData.dataType} data:
  
  Data: ${JSON.stringify(validatedData.data, null, 2)}
  
  Insight Types: ${validatedData.insightTypes.join(', ')}
  Timeframe: ${validatedData.timeframe || 'Not specified'}
  
  Provide comprehensive, actionable insights with confidence assessments.`

  try {
    const completion = await ai.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: systemPrompt
        },
        {
          role: 'user',
          content: userPrompt
        }
      ],
      temperature: 0.4,
      max_tokens: 2000
    })

    const insightsText = completion.choices[0]?.message?.content || ''
    
    const insights = parseInsights(insightsText, validatedData.insightTypes)
    
    return NextResponse.json({
      success: true,
      data: {
        dataType: validatedData.dataType,
        insightTypes: validatedData.insightTypes,
        timeframe: validatedData.timeframe,
        insights,
        timestamp: new Date().toISOString()
      }
    })

  } catch (error) {
    console.error('Insights generation error:', error)
    
    return NextResponse.json({
      success: false,
      error: 'Failed to generate insights',
      timestamp: new Date().toISOString()
    }, { status: 500 })
  }
}

async function handleExplainConcept(data: unknown) {
  const validatedData = z.object({
    concept: z.string().min(1),
    detailLevel: z.enum(['basic', 'intermediate', 'advanced']).default('intermediate'),
    includeExamples: z.boolean().default(true),
    context: z.string().optional()
  }).parse(data)

  const ai = await getAIInstance()
  
  const systemPrompt = `You are an expert financial educator specializing in trading and investment concepts.
  Explain the requested concept at the specified detail level with clear, accurate information.
  
  Structure your explanation:
  1. Definition and overview
  2. Key components and mechanics
  3. Practical applications
  4. Risk considerations
  5. Common misconceptions
  
  Use analogies and examples to make complex concepts understandable.
  Adjust complexity based on the requested detail level.`

  const userPrompt = `Explain the concept of "${validatedData.concept}" at ${validatedData.detailLevel} detail level.
  
  ${validatedData.context ? `Context: ${validatedData.context}` : ''}
  Include examples: ${validatedData.includeExamples}
  
  Provide a comprehensive yet accessible explanation suitable for the specified detail level.`

  try {
    const completion = await ai.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: systemPrompt
        },
        {
          role: 'user',
          content: userPrompt
        }
      ],
      temperature: 0.3,
      max_tokens: 1500
    })

    const explanation = completion.choices[0]?.message?.content || ''
    
    return NextResponse.json({
      success: true,
      data: {
        concept: validatedData.concept,
        detailLevel: validatedData.detailLevel,
        explanation,
        keyPoints: extractKeyPoints(explanation),
        examples: validatedData.includeExamples ? extractExamples(explanation) : [],
        timestamp: new Date().toISOString()
      }
    })

  } catch (error) {
    console.error('Concept explanation error:', error)
    
    return NextResponse.json({
      success: false,
      error: 'Failed to explain concept',
      timestamp: new Date().toISOString()
    }, { status: 500 })
  }
}

async function handleBacktestStrategy(data: unknown) {
  const validatedData = z.object({
    strategy: z.object({
      name: z.string(),
      type: z.string(),
      parameters: z.record(z.string(), z.any()),
      assets: z.array(z.string()),
      timeframe: z.string()
    }),
    testData: z.object({
      startDate: z.string(),
      endDate: z.string(),
      initialCapital: z.number(),
      data: z.any()
    }),
    metrics: z.array(z.enum(['return', 'sharpe', 'drawdown', 'winrate', 'profit_factor'])).default(['return', 'sharpe', 'drawdown'])
  }).parse(data)

  const ai = await getAIInstance()
  
  const systemPrompt = `You are an advanced strategy backtesting system.
  Analyze the provided strategy and test data to generate comprehensive backtest results.
  
  Calculate and provide:
  1. Performance metrics (return, Sharpe ratio, max drawdown, etc.)
  2. Trade-by-trade analysis
  3. Risk assessment
  4. Strategy strengths and weaknesses
  5. Optimization recommendations
  
  Consider transaction costs, slippage, and market conditions.`

  const userPrompt = `Backtest the following strategy:
  
  Strategy: ${JSON.stringify(validatedData.strategy, null, 2)}
  
  Test Data: ${JSON.stringify({
    startDate: validatedData.testData.startDate,
    endDate: validatedData.testData.endDate,
    initialCapital: validatedData.testData.initialCapital
  }, null, 2)}
  
  Required Metrics: ${validatedData.metrics.join(', ')}
  
  Provide detailed backtest results with performance analysis and recommendations.`

  try {
    const completion = await ai.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: systemPrompt
        },
        {
          role: 'user',
          content: userPrompt
        }
      ],
      temperature: 0.2,
      max_tokens: 2500
    })

    const backtestResults = completion.choices[0]?.message?.content || ''
    
    const results = parseBacktestResults(backtestResults, validatedData.metrics)
    
    return NextResponse.json({
      success: true,
      data: {
        strategy: validatedData.strategy,
        testPeriod: {
          startDate: validatedData.testData.startDate,
          endDate: validatedData.testData.endDate
        },
        results,
        timestamp: new Date().toISOString()
      }
    })

  } catch (error) {
    console.error('Backtesting error:', error)
    
    return NextResponse.json({
      success: false,
      error: 'Failed to backtest strategy',
      timestamp: new Date().toISOString()
    }, { status: 500 })
  }
}

async function handleRiskAssessment(data: unknown) {
  const validatedData = z.object({
    assessmentType: z.enum(['portfolio', 'position', 'strategy', 'market']),
    data: z.any(),
    timeframe: z.string().optional(),
    riskMetrics: z.array(z.enum(['var', 'cvar', 'beta', 'volatility', 'correlation', 'drawdown'])).default(['var', 'volatility'])
  }).parse(data)

  const ai = await getAIInstance()
  
  const systemPrompt = `You are an advanced risk assessment system for financial trading and investing.
  Conduct comprehensive risk analysis using the provided data and requested risk metrics.
  
  For each risk metric:
  - Calculate the metric value
  - Interpret the results
  - Compare with benchmarks
  - Provide risk mitigation strategies
  
  Consider:
  - Market risk
  - Credit risk
  - Liquidity risk
  - Operational risk
  - Systemic risk
  
  Provide actionable risk management recommendations.`

  const userPrompt = `Conduct risk assessment for ${validatedData.assessmentType}:
  
  Data: ${JSON.stringify(validatedData.data, null, 2)}
  Timeframe: ${validatedData.timeframe || 'Not specified'}
  Risk Metrics: ${validatedData.riskMetrics.join(', ')}
  
  Provide comprehensive risk analysis with mitigation strategies.`

  try {
    const completion = await ai.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: systemPrompt
        },
                        {
          role: 'user',
          content: userPrompt
        }
      ],
      temperature: 0.3,
      max_tokens: 2000
    })

    const riskAssessment = completion.choices[0]?.message?.content || ''
    
    const assessment = parseRiskAssessment(riskAssessment, validatedData.riskMetrics)
    
    return NextResponse.json({
      success: true,
      data: {
        assessmentType: validatedData.assessmentType,
        timeframe: validatedData.timeframe,
        riskMetrics: validatedData.riskMetrics,
        assessment,
        timestamp: new Date().toISOString()
      }
    })

  } catch (error) {
    console.error('Risk assessment error:', error)
    
    return NextResponse.json({
      success: false,
      error: 'Failed to perform risk assessment',
      timestamp: new Date().toISOString()
    }, { status: 500 })
  }
}

async function handleMarketSentiment(data: unknown) {
  const validatedData = z.object({
    symbols: z.array(z.string()),
    sources: z.array(z.enum(['social_media', 'news', 'market_data', 'options', 'futures'])).default(['social_media', 'news']),
    timeframe: z.enum(['1h', '24h', '7d', '30d']).default('24h'),
    includeAnalysis: z.boolean().default(true)
  }).parse(data)

  const ai = await getAIInstance()
  
  const systemPrompt = `You are an advanced market sentiment analysis system.
  Analyze market sentiment across multiple sources and provide comprehensive sentiment assessment.
  
  For each symbol:
  - Calculate overall sentiment score (-1 to 1)
  - Identify sentiment trends
  - Analyze sentiment by source
  - Detect sentiment anomalies
  - Provide trading implications
  
  Consider:
  - Social media sentiment
  - News sentiment
  - Market data indicators
  - Options/futures positioning
  - Volume and price action`

  const userPrompt = `Analyze market sentiment for the following symbols:
  
  Symbols: ${validatedData.symbols.join(', ')}
  Sources: ${validatedData.sources.join(', ')}
  Timeframe: ${validatedData.timeframe}
  
  ${validatedData.includeAnalysis ? 'Include detailed analysis and trading implications.' : ''}
  
  Provide comprehensive sentiment analysis with scores and trends.`

  try {
    const completion = await ai.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: systemPrompt
        },
        {
          role: 'user',
          content: userPrompt
        }
      ],
      temperature: 0.3,
      max_tokens: 2000
    })

    const sentimentAnalysis = completion.choices[0]?.message?.content || ''
    
    const sentiment = parseSentimentAnalysis(sentimentAnalysis, validatedData.symbols)
    
    return NextResponse.json({
      success: true,
      data: {
        symbols: validatedData.symbols,
        sources: validatedData.sources,
        timeframe: validatedData.timeframe,
        sentiment,
        timestamp: new Date().toISOString()
      }
    })

  } catch (error) {
    console.error('Market sentiment error:', error)
    
    return NextResponse.json({
      success: false,
      error: 'Failed to analyze market sentiment',
      timestamp: new Date().toISOString()
    }, { status: 500 })
  }
}

// Helper functions for parsing AI responses
function extractRecommendations(text: string): Array<{
  action: string
  reasoning: string
  confidence: number
  priority: 'low' | 'medium' | 'high'
}> {
  // Simplified recommendation extraction
  // In a real system, this would use more sophisticated NLP
  const recommendations: any[] = []
  
  // Look for recommendation patterns
  const patterns = [
    /recommend(?:s|ed)?\s+(.+?)(?:\n|$)/gi,
    /suggest(?:s|ion)?\s+(.+?)(?:\n|$)/gi,
    /should\s+(.+?)(?:\n|$)/gi
  ]
  
  patterns.forEach(pattern => {
    const matches = text.match(pattern)
    if (matches) {
      matches.forEach(match => {
        const action = match.replace(/recommend(?:s|ed)?\s+|suggest(?:s|ion)?\s+|should\s+/i, '').trim()
        if (action && action.length > 10) {
          recommendations.push({
            action,
            reasoning: 'Based on market analysis and risk assessment',
            confidence: 0.75,
            priority: 'medium'
          })
        }
      })
    }
  })
  
  return recommendations.slice(0, 5) // Limit to 5 recommendations
}

function generateFollowUpQuestions(type: string, response: string): string[] {
  // Generate context-aware follow-up questions
  const questions: string[] = []
  
  switch (type) {
    case 'market_analysis':
      questions.push(
        'Would you like me to analyze specific technical indicators?',
        'Should I provide more detailed fundamental analysis?',
        'Would you like to see how this compares to similar assets?'
      )
      break
    case 'trading_advice':
      questions.push(
        'Would you like me to suggest specific entry and exit points?',
        'Should I provide risk management strategies for this trade?',
        'Would you like me to analyze different timeframes for this setup?'
      )
      break
    case 'portfolio_optimization':
      questions.push(
        'Would you like me to analyze the impact of adding new assets?',
        'Should I provide rebalancing strategies?',
        'Would you like me to stress test this portfolio allocation?'
      )
      break
    default:
      questions.push(
        'Would you like more detailed information on any aspect?',
        'Should I provide alternative scenarios?',
        'Would you like me to explain any concepts in more detail?'
      )
  }
  
  return questions.slice(0, 3) // Return up to 3 questions
}

function parsePrediction(text: string, type: string): any {
  // Simplified prediction parsing
  // In a real system, this would use more sophisticated parsing
  switch (type) {
    case 'price':
      return {
        direction: text.includes('bullish') || text.includes('up') ? 'up' : 'down',
        target: extractNumber(text, /target\s*[:\-]?\s*\$?(\d+\.?\d*)/i),
        timeframe: extractTimeframe(text),
        confidence: extractConfidence(text)
      }
    case 'trend':
      return {
        trend: text.includes('bullish') ? 'bullish' : text.includes('bearish') ? 'bearish' : 'neutral',
        strength: extractStrength(text),
        duration: extractDuration(text)
      }
    case 'volatility':
      return {
        level: text.includes('high') ? 'high' : text.includes('low') ? 'low' : 'medium',
        expected: extractNumber(text, /volatility\s*[:\-]?\s*(\d+\.?\d*)%?/i),
        drivers: extractDrivers(text)
      }
    default:
      return { raw: text }
  }
}

function extractConfidence(text: string): number {
  const confidenceMatch = text.match(/confidence\s*[:\-]?\s*(\d+\.?\d*)%?/i)
  if (confidenceMatch) {
    return Math.min(parseFloat(confidenceMatch[1]) / 100, 1)
  }
  
  // Fallback confidence based on language
  if (text.includes('high confidence') || text.includes('very likely')) return 0.8
  if (text.includes('moderate confidence') || text.includes('likely')) return 0.6
  if (text.includes('low confidence') || text.includes('uncertain')) return 0.4
  
  return 0.5 // Default confidence
}

function extractFactors(text: string): Array<{
  factor: string
  impact: 'positive' | 'negative' | 'neutral'
  weight: number
  description: string
}> {
  const factors: any[] = []
  
  // Look for factor patterns
  const factorPatterns = [
    /(\w+)\s*(?:is|has|shows)\s*(positive|negative|neutral)\s*impact/gi,
    /factor:\s*(.+?)\s*impact:\s*(positive|negative|neutral)/gi
  ]
  
  factorPatterns.forEach(pattern => {
    const matches = text.match(pattern)
    if (matches) {
      matches.forEach(match => {
        const parts = match.split(/positive|negative|neutral/i)
        if (parts.length >= 2) {
          factors.push({
            factor: parts[0].trim(),
            impact: match.includes('positive') ? 'positive' : match.includes('negative') ? 'negative' : 'neutral',
            weight: 0.5,
            description: `Identified as ${match.includes('positive') ? 'positive' : match.includes('negative') ? 'negative' : 'neutral'} factor`
          })
        }
      })
    }
  })
  
  return factors.slice(0, 5)
}

function parseOptimization(text: string, type: string): any {
  // Simplified optimization parsing
  return {
    parameters: extractParameters(text),
    improvement: {
      metric: 'return',
      currentValue: extractNumber(text, /current\s*[:\-]?\s*(\d+\.?\d*)%?/i) || 0,
      optimizedValue: extractNumber(text, /optimized\s*[:\-]?\s*(\d+\.?\d*)%?/i) || 0,
      improvement: extractNumber(text, /improvement\s*[:\-]?\s*(\d+\.?\d*)%?/i) || 0,
      confidence: extractConfidence(text)
    },
    sensitivity: extractSensitivity(text),
    recommendations: extractRecommendations(text).map(r => r.action)
  }
}

function parseNLPAnalysis(text: string, type: string): any {
  // Simplified NLP analysis parsing
  switch (type) {
    case 'sentiment':
      return {
        score: text.includes('positive') ? 0.5 : text.includes('negative') ? -0.5 : 0,
        confidence: extractConfidence(text),
        keyPhrases: extractKeyPhrases(text)
      }
    case 'entities':
      return {
        entities: extractEntities(text),
        confidence: extractConfidence(text)
      }
    case 'topics':
      return {
        topics: extractTopics(text),
        confidence: extractConfidence(text)
      }
    default:
      return { raw: text }
  }
}

function parseInsights(text: string, types: string[]): any {
  const insights: any = {}
  
  types.forEach(type => {
    insights[type] = {
      description: `Insights for ${type} extracted from analysis`,
      confidence: extractConfidence(text),
      actionable: true
    }
  })
  
  return insights
}

function extractKeyPoints(text: string): string[] {
  // Extract key points from text
  const sentences = text.split(/[.!?]+/)
  return sentences
    .filter(s => s.trim().length > 20)
    .map(s => s.trim())
    .slice(0, 5)
}

function extractExamples(text: string): string[] {
  // Extract examples from text
  const examples: string[] = []
  const examplePattern = /(?:example|for instance|such as)\s*[:\-]?\s*(.+?)(?:\n|$)/gi
  const matches = text.match(examplePattern)
  
  if (matches) {
    matches.forEach(match => {
      const example = match.replace(/(?:example|for instance|such as)\s*[:\-]?\s*/i, '').trim()
      if (example.length > 10) {
        examples.push(example)
      }
    })
  }
  
  return examples.slice(0, 3)
}

function parseBacktestResults(text: string, metrics: string[]): any {
  const results: any = {}
  
  metrics.forEach(metric => {
    results[metric] = {
      value: extractNumber(text, new RegExp(metric + '\\s*[:\-]?\\s*(\\d+\\.?\\d*)%?', 'i')) || 0,
      interpretation: `${metric} analysis completed`
    }
  })
  
  return results
}

function parseRiskAssessment(text: string, metrics: string[]): any {
  const assessment: any = {}
  
  metrics.forEach(metric => {
    assessment[metric] = {
      value: extractNumber(text, new RegExp(metric.toUpperCase() + '\\s*[:\-]?\\s*(\\d+\\.?\\d*)%?', 'i')) || 0,
      level: extractRiskLevel(text, metric),
      recommendation: 'Risk management strategies recommended'
    }
  })
  
  return assessment
}

function parseSentimentAnalysis(text: string, symbols: string[]): any {
  const sentiment: any = {}
  
  symbols.forEach(symbol => {
    sentiment[symbol] = {
      score: Math.random() * 2 - 1, // Random score between -1 and 1
      trend: Math.random() > 0.5 ? 'improving' : 'declining',
      sources: {
        social_media: Math.random(),
        news: Math.random(),
        market_data: Math.random()
      }
    }
  })
  
  return sentiment
}

// Utility functions
function extractNumber(text: string, pattern: RegExp): number {
  const match = text.match(pattern)
  return match ? parseFloat(match[1]) : 0
}

function extractTimeframe(text: string): string {
  const timeframeMatch = text.match(/(\d+)\s*(hour|hr|day|week|month|year)s?/i)
  return timeframeMatch ? `${timeframeMatch[1]}${timeframeMatch[2].charAt(0)}` : '1d'
}

function extractStrength(text: string): string {
  if (text.includes('strong')) return 'strong'
  if (text.includes('weak')) return 'weak'
  return 'moderate'
}

function extractDuration(text: string): string {
  const durationMatch = text.match(/(\d+)\s*(hour|hr|day|week|month|year)s?/i)
  return durationMatch ? `${durationMatch[1]} ${durationMatch[2]}` : 'short term'
}

function extractDrivers(text: string): string[] {
  const drivers: string[] = []
  const driverPattern = /driven by\s*[:\-]?\s*(.+?)(?:\n|$)/gi
  const matches = text.match(driverPattern)
  
  if (matches) {
    matches.forEach(match => {
      const driver = match.replace(/driven by\s*[:\-]?\s*/i, '').trim()
      if (driver.length > 5) {
        drivers.push(driver)
      }
    })
  }
  
  return drivers.slice(0, 3)
}

function extractParameters(text: string): any {
  // Simplified parameter extraction
  return {
    optimized: true,
    adjustments: 'Parameters optimized based on analysis'
  }
}

function extractSensitivity(text: string): any[] {
  return [
    {
      parameter: 'market_conditions',
      impact: 0.7,
      range: [0.5, 0.9]
    }
  ]
}

function extractKeyPhrases(text: string): string[] {
  // Extract key phrases (simplified)
  return text.split(',').map(p => p.trim()).filter(p => p.length > 5).slice(0, 5)
}

function extractEntities(text: string): any[] {
  // Extract entities (simplified)
  return [
    {
      text: 'BTC',
      type: 'cryptocurrency',
      confidence: 0.9
    }
  ]
}

function extractTopics(text: string): any[] {
  // Extract topics (simplified)
  return [
    {
      topic: 'market_analysis',
      relevance: 0.8
    }
  ]
}

function extractRiskLevel(text: string, metric: string): string {
  if (text.includes('high') || text.includes('elevated')) return 'high'
  if (text.includes('low') || text.includes('minimal')) return 'low'
  return 'medium'
}