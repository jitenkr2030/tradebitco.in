import { NextRequest } from 'next/server'

export interface OpenApiSpec {
  openapi: string
  info: {
    title: string
    description: string
    version: string
    contact: {
      name: string
      email: string
      url: string
    }
    license: {
      name: string
      url: string
    }
  }
  servers: Array<{
    url: string
    description: string
  }>
  paths: Record<string, any>
  components: {
    schemas: Record<string, any>
    securitySchemes: Record<string, any>
  }
  tags: Array<{
    name: string
    description: string
  }>
  externalDocs: {
    description: string
    url: string
  }
}

export const createOpenApiSpec = (baseUrl: string): OpenApiSpec => {
  return {
    openapi: '3.0.0',
    info: {
      title: 'TradeBitcoin API',
      description: 'Advanced Bitcoin trading platform API with real-time analytics, automated trading, and portfolio management',
      version: '1.0.0',
      contact: {
        name: 'TradeBitcoin API Team',
        email: 'api@tradebitcoin.com',
        url: 'https://tradebitcoin.com'
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT'
      }
    },
    servers: [
      {
        url: baseUrl,
        description: 'Production server'
      },
      {
        url: 'http://localhost:3000',
        description: 'Development server'
      }
    ],
    tags: [
      {
        name: 'Authentication',
        description: 'User authentication and session management'
      },
      {
        name: 'Trading',
        description: 'Core trading operations and order management'
      },
      {
        name: 'Market Data',
        description: 'Real-time market data and price information'
      },
      {
        name: 'Portfolio',
        description: 'Portfolio management and analytics'
      },
      {
        name: 'Exchanges',
        description: 'Exchange integration and management'
      },
      {
        name: 'Trading Bots',
        description: 'Automated trading bots and strategies'
      },
      {
        name: 'Analytics',
        description: 'Market analysis and trading analytics'
      },
      {
        name: 'Billing',
        description: 'Subscription and billing management'
      },
      {
        name: 'Security',
        description: 'Security monitoring and logs'
      },
      {
        name: 'WebSocket',
        description: 'Real-time data streaming'
      }
    ],
    externalDocs: {
      description: 'TradeBitcoin Documentation',
      url: 'https://docs.tradebitcoin.com'
    },
    paths: {
      '/api': {
        get: {
          tags: ['General'],
          summary: 'API Root',
          description: 'Returns information about the API including available endpoints, version, and documentation links',
          responses: {
            '200': {
              description: 'API information retrieved successfully',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/ApiInfo'
                  }
                }
              }
            }
          }
        }
      },
      '/api/health': {
        get: {
          tags: ['General'],
          summary: 'Health Check',
          description: 'Basic health check endpoint to verify API is running and responding',
          responses: {
            '200': {
              description: 'API is healthy',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/HealthResponse'
                  }
                }
              }
            }
          }
        }
      },
      '/api/health/detailed': {
        get: {
          tags: ['General'],
          summary: 'Detailed Health Check',
          description: 'Comprehensive health check including database, cache, and external services',
          responses: {
            '200': {
              description: 'Detailed health status',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/DetailedHealthResponse'
                  }
                }
              }
            }
          }
        }
      },
      '/api/auth/login': {
        post: {
          tags: ['Authentication'],
          summary: 'User Login',
          description: 'Authenticate user credentials and return access token',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/LoginRequest'
                }
              }
            }
          },
          responses: {
            '200': {
              description: 'Login successful',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/LoginResponse'
                  }
                }
              }
            },
            '400': {
              description: 'Invalid credentials'
            },
            '429': {
              description: 'Too many login attempts'
            }
          }
        }
      },
      '/api/auth/register': {
        post: {
          tags: ['Authentication'],
          summary: 'User Registration',
          description: 'Register a new user account',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/RegisterRequest'
                }
              }
            }
          },
          responses: {
            '200': {
              description: 'Registration successful',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/RegisterResponse'
                  }
                }
              }
            },
            '400': {
              description: 'Invalid registration data'
            },
            '409': {
              description: 'User already exists'
            }
          }
        }
      },
      '/api/auth/logout': {
        post: {
          tags: ['Authentication'],
          summary: 'User Logout',
          description: 'Terminate user session',
          security: [
            {
              bearerAuth: []
            }
          ],
          responses: {
            '200': {
              description: 'Logout successful',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/LogoutResponse'
                  }
                }
              }
            },
            '401': {
              description: 'Unauthorized'
            }
          }
        }
      },
      '/api/auth/session': {
        get: {
          tags: ['Authentication'],
          summary: 'Get Session',
          description: 'Get current user session information',
          security: [
            {
              bearerAuth: []
            }
          ],
          responses: {
            '200': {
              description: 'Session information retrieved',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/SessionResponse'
                  }
                }
              }
            },
            '401': {
              description: 'Unauthorized'
            }
          }
        }
      },
      '/api/trading': {
        get: {
          tags: ['Trading'],
          summary: 'Get Trading Data',
          description: 'Retrieve comprehensive trading data including market statistics, user positions, and recent trades',
          security: [
            {
              bearerAuth: []
            }
          ],
          parameters: [
            {
              name: 'symbols',
              in: 'query',
              description: 'Comma-separated list of trading symbols',
              required: false,
              schema: {
                type: 'string',
                default: 'all'
              }
            },
            {
              name: 'timeframe',
              in: 'query',
              description: 'Timeframe for data aggregation',
              required: false,
              schema: {
                type: 'string',
                enum: ['1m', '5m', '15m', '1h', '4h', '1d', '1w', '1M'],
                default: '1d'
              }
            },
            {
              name: 'limit',
              in: 'query',
              description: 'Maximum number of records to return',
              required: false,
              schema: {
                type: 'integer',
                minimum: 1,
                maximum: 1000,
                default: 50
              }
            }
          ],
          responses: {
            '200': {
              description: 'Trading data retrieved successfully',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/TradingDataResponse'
                  }
                }
              }
            },
            '401': {
              description: 'Unauthorized'
            },
            '400': {
              description: 'Invalid parameters'
            }
          }
        }
      },
      '/api/market-data': {
        get: {
          tags: ['Market Data'],
          summary: 'Get Market Data',
          description: 'Get real-time market data for specified symbols',
          parameters: [
            {
              name: 'symbols',
              in: 'query',
              description: 'Comma-separated list of trading symbols',
              required: true,
              schema: {
                type: 'string'
              }
            },
            {
              name: 'interval',
              in: 'query',
              description: 'Data interval',
              required: false,
              schema: {
                type: 'string',
                enum: ['1m', '5m', '15m', '1h', '1d'],
                default: '1h'
              }
            }
          ],
          responses: {
            '200': {
              description: 'Market data retrieved successfully',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/MarketDataResponse'
                  }
                }
              }
            },
            '400': {
              description: 'Invalid parameters'
            }
          }
        }
      },
      '/api/exchanges': {
        get: {
          tags: ['Exchanges'],
          summary: 'Get Exchanges',
          description: 'Get list of supported exchanges and their status',
          security: [
            {
              bearerAuth: []
            }
          ],
          responses: {
            '200': {
              description: 'Exchanges retrieved successfully',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/ExchangesResponse'
                  }
                }
              }
            },
            '401': {
              description: 'Unauthorized'
            }
          }
        }
      },
      '/api/bots': {
        get: {
          tags: ['Trading Bots'],
          summary: 'Get Trading Bots',
          description: 'Get list of user\'s trading bots and their status',
          security: [
            {
              bearerAuth: []
            }
          ],
          responses: {
            '200': {
              description: 'Trading bots retrieved successfully',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/BotsResponse'
                  }
                }
              }
            },
            '401': {
              description: 'Unauthorized'
            }
          }
        },
        post: {
          tags: ['Trading Bots'],
          summary: 'Create Trading Bot',
          description: 'Create a new trading bot with specified strategy',
          security: [
            {
              bearerAuth: []
            }
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/CreateBotRequest'
                }
              }
            }
          },
          responses: {
            '200': {
              description: 'Trading bot created successfully',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/BotResponse'
                  }
                }
              }
            },
            '400': {
              description: 'Invalid bot configuration'
            },
            '401': {
              description: 'Unauthorized'
            }
          }
        }
      },
      '/api/portfolio/tax': {
        get: {
          tags: ['Portfolio'],
          summary: 'Get Tax Report',
          description: 'Generate tax report for portfolio transactions',
          security: [
            {
              bearerAuth: []
            }
          ],
          parameters: [
            {
              name: 'year',
              in: 'query',
              description: 'Tax year',
              required: false,
              schema: {
                type: 'integer',
                default: new Date().getFullYear()
              }
            },
            {
              name: 'format',
              in: 'query',
              description: 'Report format',
              required: false,
              schema: {
                type: 'string',
                enum: ['json', 'csv'],
                default: 'json'
              }
            }
          ],
          responses: {
            '200': {
              description: 'Tax report generated successfully',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/TaxReportResponse'
                  }
                }
              }
            },
            '401': {
              description: 'Unauthorized'
            }
          }
        }
      },
      '/api/sentiment-analysis': {
        get: {
          tags: ['Analytics'],
          summary: 'Get Sentiment Analysis',
          description: 'Get sentiment analysis for specified symbols',
          parameters: [
            {
              name: 'symbols',
              in: 'query',
              description: 'Comma-separated list of trading symbols',
              required: true,
              schema: {
                type: 'string'
              }
            },
            {
              name: 'source',
              in: 'query',
              description: 'Data source for sentiment analysis',
              required: false,
              schema: {
                type: 'string',
                enum: ['twitter', 'reddit', 'news', 'all'],
                default: 'all'
              }
            }
          ],
          responses: {
            '200': {
              description: 'Sentiment analysis retrieved successfully',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/SentimentAnalysisResponse'
                  }
                }
              }
            },
            '400': {
              description: 'Invalid parameters'
            }
          }
        }
      },
      '/api/monitoring/metrics': {
        get: {
          tags: ['General'],
          summary: 'Get System Metrics',
          description: 'Get system performance metrics and monitoring data',
          security: [
            {
              bearerAuth: []
            }
          ],
          responses: {
            '200': {
              description: 'System metrics retrieved successfully',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/SystemMetricsResponse'
                  }
                }
              }
            },
            '401': {
              description: 'Unauthorized'
            }
          }
        }
      }
    },
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT token obtained from /api/auth/login endpoint'
        }
      },
      schemas: {
        ApiInfo: {
          type: 'object',
          properties: {
            message: {
              type: 'string',
              example: 'Welcome to the Trading Platform API'
            },
            version: {
              type: 'string',
              example: '1.0.0'
            },
            timestamp: {
              type: 'string',
              format: 'date-time'
            },
            endpoints: {
              type: 'object',
              description: 'Available API endpoints'
            },
            documentation: {
              type: 'object',
              properties: {
                swagger: {
                  type: 'string',
                  example: '/api-docs'
                },
                postman: {
                  type: 'string',
                  example: 'https://documenter.getpostman.com/view/your-collection'
                }
              }
            }
          }
        },
        HealthResponse: {
          type: 'object',
          properties: {
            status: {
              type: 'string',
              enum: ['healthy'],
              example: 'healthy'
            },
            timestamp: {
              type: 'string',
              format: 'date-time'
            },
            uptime: {
              type: 'number',
              description: 'Server uptime in seconds',
              example: 86400
            },
            version: {
              type: 'string',
              example: '1.0.0'
            }
          }
        },
        DetailedHealthResponse: {
          type: 'object',
          properties: {
            status: {
              type: 'string',
              enum: ['healthy', 'degraded', 'unhealthy'],
              example: 'healthy'
            },
            timestamp: {
              type: 'string',
              format: 'date-time'
            },
            uptime: {
              type: 'number',
              example: 86400
            },
            version: {
              type: 'string',
              example: '1.0.0'
            },
            services: {
              type: 'object',
              properties: {
                database: {
                  type: 'object',
                  properties: {
                    status: {
                      type: 'string',
                      enum: ['healthy', 'unhealthy'],
                      example: 'healthy'
                    },
                    responseTime: {
                      type: 'number',
                      example: 15.5
                    }
                  }
                },
                cache: {
                  type: 'object',
                  properties: {
                    status: {
                      type: 'string',
                      enum: ['healthy', 'unhealthy'],
                      example: 'healthy'
                    },
                    responseTime: {
                      type: 'number',
                      example: 2.3
                    }
                  }
                },
                external: {
                  type: 'object',
                  properties: {
                    status: {
                      type: 'string',
                      enum: ['healthy', 'degraded', 'unhealthy'],
                      example: 'healthy'
                    },
                    responseTime: {
                      type: 'number',
                      example: 45.2
                    }
                  }
                }
              }
            }
          }
        },
        LoginRequest: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: {
              type: 'string',
              format: 'email',
              example: 'user@example.com'
            },
            password: {
              type: 'string',
              minLength: 8,
              example: 'Password123'
            }
          }
        },
        LoginResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: true
            },
            token: {
              type: 'string',
              example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
            },
            user: {
              type: 'object',
              properties: {
                id: {
                  type: 'string',
                  example: 'user_123'
                },
                email: {
                  type: 'string',
                  example: 'user@example.com'
                },
                name: {
                  type: 'string',
                  example: 'John Doe'
                }
              }
            },
            expiresAt: {
              type: 'string',
              format: 'date-time'
            }
          }
        },
        RegisterRequest: {
          type: 'object',
          required: ['email', 'password', 'name'],
          properties: {
            email: {
              type: 'string',
              format: 'email',
              example: 'user@example.com'
            },
            password: {
              type: 'string',
              minLength: 8,
              example: 'Password123'
            },
            name: {
              type: 'string',
              example: 'John Doe'
            }
          }
        },
        RegisterResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: true
            },
            userId: {
              type: 'string',
              example: 'user_123'
            },
            message: {
              type: 'string',
              example: 'Account created successfully'
            }
          }
        },
        LogoutResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: true
            },
            message: {
              type: 'string',
              example: 'Logged out successfully'
            }
          }
        },
        SessionResponse: {
          type: 'object',
          properties: {
            user: {
              type: 'object',
              properties: {
                id: {
                  type: 'string',
                  example: 'user_123'
                },
                email: {
                  type: 'string',
                  example: 'user@example.com'
                },
                name: {
                  type: 'string',
                  example: 'John Doe'
                }
              }
            },
            expiresAt: {
              type: 'string',
              format: 'date-time'
            }
          }
        },
        TradingDataResponse: {
          type: 'object',
          properties: {
            data: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  symbol: {
                    type: 'string',
                    example: 'BTC/USD'
                  },
                  price: {
                    type: 'number',
                    example: 45000.00
                  },
                  change24h: {
                    type: 'number',
                    example: 2.5
                  },
                  volume24h: {
                    type: 'number',
                    example: 1000000000
                  },
                  timestamp: {
                    type: 'string',
                    format: 'date-time'
                  }
                }
              }
            },
            pagination: {
              type: 'object',
              properties: {
                total: {
                  type: 'integer',
                  example: 1
                },
                limit: {
                  type: 'integer',
                  example: 50
                },
                offset: {
                  type: 'integer',
                  example: 0
                }
              }
            }
          }
        },
        MarketDataResponse: {
          type: 'object',
          properties: {
            symbols: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  symbol: {
                    type: 'string',
                    example: 'BTC/USD'
                  },
                  price: {
                    type: 'number',
                    example: 45000.00
                  },
                  bid: {
                    type: 'number',
                    example: 44900.00
                  },
                  ask: {
                    type: 'number',
                    example: 45100.00
                  },
                  volume24h: {
                    type: 'number',
                    example: 1000000000
                  },
                  timestamp: {
                    type: 'string',
                    format: 'date-time'
                  }
                }
              }
            }
          }
        },
        ExchangesResponse: {
          type: 'object',
          properties: {
            exchanges: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: {
                    type: 'string',
                    example: 'binance'
                  },
                  name: {
                    type: 'string',
                    example: 'Binance'
                  },
                  status: {
                    type: 'string',
                    enum: ['active', 'inactive', 'maintenance'],
                    example: 'active'
                  },
                  features: {
                    type: 'array',
                    items: {
                      type: 'string',
                      example: 'spot'
                    }
                  }
                }
              }
            }
          }
        },
        CreateBotRequest: {
          type: 'object',
          required: ['name', 'strategy', 'symbol', 'config'],
          properties: {
            name: {
              type: 'string',
              example: 'BTC Trend Following'
            },
            strategy: {
              type: 'string',
              enum: ['trend_following', 'mean_reversion', 'grid_trading', 'arbitrage', 'dca'],
              example: 'trend_following'
            },
            symbol: {
              type: 'string',
              example: 'BTC/USD'
            },
            config: {
              type: 'object',
              properties: {
                timeframe: {
                  type: 'string',
                  example: '1h'
                },
                amount: {
                  type: 'number',
                  example: 0.1
                },
                risk: {
                  type: 'number',
                  minimum: 0,
                  maximum: 1,
                  example: 0.02
                }
              }
            }
          }
        },
        BotResponse: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              example: 'bot_123'
            },
            name: {
              type: 'string',
              example: 'BTC Trend Following'
            },
            strategy: {
              type: 'string',
              example: 'trend_following'
            },
            symbol: {
              type: 'string',
              example: 'BTC/USD'
            },
            status: {
              type: 'string',
              enum: ['active', 'inactive', 'error'],
              example: 'active'
            },
            createdAt: {
              type: 'string',
              format: 'date-time'
            },
            lastRun: {
              type: 'string',
              format: 'date-time'
            }
          }
        },
        BotsResponse: {
          type: 'object',
          properties: {
            bots: {
              type: 'array',
              items: {
                $ref: '#/components/schemas/BotResponse'
              }
            }
          }
        },
        TaxReportResponse: {
          type: 'object',
          properties: {
            year: {
              type: 'integer',
              example: 2024
            },
            transactions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: {
                    type: 'string',
                    example: 'tx_123'
                  },
                  date: {
                    type: 'string',
                    format: 'date-time'
                  },
                  type: {
                    type: 'string',
                    enum: ['buy', 'sell'],
                    example: 'buy'
                  },
                  symbol: {
                    type: 'string',
                    example: 'BTC/USD'
                  },
                  amount: {
                    type: 'number',
                    example: 0.1
                  },
                  price: {
                    type: 'number',
                    example: 45000.00
                  },
                  gain: {
                    type: 'number',
                    example: 500.00
                  }
                }
              }
            },
            summary: {
              type: 'object',
              properties: {
                totalGain: {
                  type: 'number',
                  example: 5000.00
                },
                totalLoss: {
                  type: 'number',
                  example: 1000.00
                },
                netGain: {
                  type: 'number',
                  example: 4000.00
                }
              }
            }
          }
        },
        SentimentAnalysisResponse: {
          type: 'object',
          properties: {
            symbols: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  symbol: {
                    type: 'string',
                    example: 'BTC/USD'
                  },
                  sentiment: {
                    type: 'string',
                    enum: ['positive', 'negative', 'neutral'],
                    example: 'positive'
                  },
                  score: {
                    type: 'number',
                    minimum: -1,
                    maximum: 1,
                    example: 0.75
                  },
                  confidence: {
                    type: 'number',
                    minimum: 0,
                    maximum: 1,
                    example: 0.85
                  },
                  sources: {
                    type: 'array',
                    items: {
                      type: 'string',
                      example: 'twitter'
                    }
                  }
                }
              }
            }
          }
        },
        SystemMetricsResponse: {
          type: 'object',
          properties: {
            system: {
              type: 'object',
              properties: {
                cpu: {
                  type: 'object',
                  properties: {
                    usage: {
                      type: 'number',
                      example: 45.5
                    },
                    cores: {
                      type: 'integer',
                      example: 8
                    }
                  }
                },
                memory: {
                  type: 'object',
                  properties: {
                    total: {
                      type: 'number',
                      example: 16777216000
                    },
                    used: {
                      type: 'number',
                      example: 8388608000
                    },
                    free: {
                      type: 'number',
                      example: 8388608000
                    }
                  }
                },
                disk: {
                  type: 'object',
                  properties: {
                    total: {
                      type: 'number',
                      example: 1000000000000
                    },
                    used: {
                      type: 'number',
                      example: 500000000000
                    },
                    free: {
                      type: 'number',
                      example: 500000000000
                    }
                  }
                }
              }
            },
            application: {
              type: 'object',
              properties: {
                uptime: {
                  type: 'number',
                  example: 86400
                },
                requests: {
                  type: 'object',
                  properties: {
                    total: {
                      type: 'integer',
                      example: 10000
                    },
                    perMinute: {
                      type: 'number',
                      example: 150
                    }
                  }
                },
                errors: {
                  type: 'object',
                  properties: {
                    total: {
                      type: 'integer',
                      example: 50
                    },
                    rate: {
                      type: 'number',
                      example: 0.005
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
}

export const getOpenApiSpec = (request: NextRequest): OpenApiSpec => {
  const baseUrl = `${request.nextUrl.protocol}//${request.nextUrl.host}`
  return createOpenApiSpec(baseUrl)
}