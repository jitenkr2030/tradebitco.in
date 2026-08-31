import { OptionType, OrderSide } from '@prisma/client'

export interface OptionPricingInput {
  underlyingPrice: number
  strikePrice: number
  timeToExpiration: number // in years
  riskFreeRate: number
  volatility: number
  optionType: OptionType
  dividendYield?: number
}

export interface OptionGreeks {
  delta: number
  gamma: number
  theta: number
  vega: number
  rho: number
  impliedVolatility: number
}

export interface OptionPrice {
  premium: number
  greeks: OptionGreeks
}

export interface BlackScholesResult extends OptionPrice {
  intrinsicValue: number
  timeValue: number
  probabilityITM: number
}

export class BlackScholesModel {
  // Standard normal distribution functions
  private static normalCDF(x: number): number {
    return 0.5 * (1 + this.erf(x / Math.sqrt(2)))
  }

  private static normalPDF(x: number): number {
    return (1 / Math.sqrt(2 * Math.PI)) * Math.exp(-0.5 * x * x)
  }

  private static erf(x: number): number {
    // Approximation of error function
    const a1 = 0.254829592
    const a2 = -0.284496736
    const a3 = 1.421413741
    const a4 = -1.453152027
    const a5 = 1.061405429
    const p = 0.3275911

    const sign = x >= 0 ? 1 : -1
    x = Math.abs(x)

    const t = 1.0 / (1.0 + p * x)
    const y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x)

    return sign * y
  }

  // Calculate d1 parameter
  private static d1(S: number, K: number, T: number, r: number, sigma: number, q: number = 0): number {
    return (Math.log(S / K) + (r - q + 0.5 * sigma * sigma) * T) / (sigma * Math.sqrt(T))
  }

  // Calculate d2 parameter
  private static d2(d1: number, T: number, sigma: number): number {
    return d1 - sigma * Math.sqrt(T)
  }

  // Black-Scholes pricing formula
  static calculatePrice(input: OptionPricingInput): BlackScholesResult {
    const { underlyingPrice: S, strikePrice: K, timeToExpiration: T, riskFreeRate: r, volatility: sigma, optionType, dividendYield: q = 0 } = input

    if (T <= 0) {
      // Option at expiration
      const intrinsicValue = Math.max(0, optionType === 'CALL' ? S - K : K - S)
      return {
        premium: intrinsicValue,
        intrinsicValue,
        timeValue: 0,
        probabilityITM: optionType === 'CALL' ? (S > K ? 1 : 0) : (K > S ? 1 : 0),
        greeks: {
          delta: optionType === 'CALL' ? (S > K ? 1 : 0) : (K > S ? -1 : 0),
          gamma: 0,
          theta: 0,
          vega: 0,
          rho: 0,
          impliedVolatility: sigma
        }
      }
    }

    const d1 = this.d1(S, K, T, r, sigma, q)
    const d2 = this.d2(d1, T, sigma)

    let premium: number
    let delta: number

    if (optionType === 'CALL') {
      premium = S * Math.exp(-q * T) * this.normalCDF(d1) - K * Math.exp(-r * T) * this.normalCDF(d2)
      delta = Math.exp(-q * T) * this.normalCDF(d1)
    } else {
      premium = K * Math.exp(-r * T) * this.normalCDF(-d2) - S * Math.exp(-q * T) * this.normalCDF(-d1)
      delta = -Math.exp(-q * T) * this.normalCDF(-d1)
    }

    // Calculate Greeks
    const gamma = Math.exp(-q * T) * this.normalPDF(d1) / (S * sigma * Math.sqrt(T))
    const theta = -(S * sigma * Math.exp(-q * T) * this.normalPDF(d1)) / (2 * Math.sqrt(T)) 
      - (optionType === 'CALL' ? 1 : -1) * r * K * Math.exp(-r * T) * this.normalCDF(optionType === 'CALL' ? d2 : -d2)
      + (optionType === 'CALL' ? -1 : 1) * q * S * Math.exp(-q * T) * this.normalCDF(optionType === 'CALL' ? d1 : -d1)
    
    const vega = S * Math.exp(-q * T) * this.normalPDF(d1) * Math.sqrt(T)
    const rho = (optionType === 'CALL' ? 1 : -1) * K * T * Math.exp(-r * T) * this.normalCDF(optionType === 'CALL' ? d2 : -d2)

    // Calculate intrinsic and time values
    const intrinsicValue = Math.max(0, optionType === 'CALL' ? S - K : K - S)
    const timeValue = premium - intrinsicValue

    // Calculate probability of being in the money
    const probabilityITM = optionType === 'CALL' ? this.normalCDF(d2) : this.normalCDF(-d2)

    return {
      premium,
      intrinsicValue,
      timeValue,
      probabilityITM,
      greeks: {
        delta,
        gamma,
        theta: theta / 365, // Convert to daily theta
        vega: vega / 100, // Convert to 1% change
        rho: rho / 100, // Convert to 1% change
        impliedVolatility: sigma
      }
    }
  }

  // Calculate implied volatility using Newton-Raphson method
  static calculateImpliedVolatility(
    marketPrice: number,
    S: number,
    K: number,
    T: number,
    r: number,
    optionType: OptionType,
    q: number = 0,
    maxIterations: number = 100,
    tolerance: number = 1e-6
  ): number {
    let sigma = 0.3 // Initial guess
    let sigmaPrev = 0
    
    for (let i = 0; i < maxIterations; i++) {
      const price = this.calculatePrice({ underlyingPrice: S, strikePrice: K, timeToExpiration: T, riskFreeRate: r, volatility: sigma, optionType, dividendYield: q })
      const vega = price.greeks.vega * 100 // Convert back from percentage
      
      if (Math.abs(vega) < tolerance) break
      
      sigmaPrev = sigma
      sigma = sigma - (price.premium - marketPrice) / vega
      
      // Ensure sigma stays positive
      sigma = Math.max(0.001, sigma)
      
      if (Math.abs(sigma - sigmaPrev) < tolerance) break
    }
    
    return sigma
  }

  // Calculate option price with dividend yield
  static calculateWithDividend(input: OptionPricingInput & { dividendYield: number }): BlackScholesResult {
    return this.calculatePrice(input)
  }

  // Calculate American option approximation (Whaley's quadratic approximation)
  static calculateAmericanPrice(input: OptionPricingInput): OptionPrice {
    const europeanPrice = this.calculatePrice(input)
    
    // For call options with no dividends, American = European
    if (input.optionType === 'CALL' && (!input.dividendYield || input.dividendYield === 0)) {
      return europeanPrice
    }

    // Simplified early exercise premium calculation
    const { underlyingPrice: S, strikePrice: K, timeToExpiration: T, riskFreeRate: r, volatility: sigma, dividendYield: q = 0 } = input
    
    if (input.optionType === 'PUT') {
      // Early exercise for puts
      const earlyExercisePremium = Math.max(0, K * Math.exp(-r * T) - S * Math.exp(-q * T))
      return {
        premium: Math.max(europeanPrice.premium, earlyExercisePremium),
        greeks: europeanPrice.greeks
      }
    }

    return europeanPrice
  }
}

export class BinomialModel {
  // Cox-Ross-Rubinstein binomial model
  static calculatePrice(
    input: OptionPricingInput,
    steps: number = 100
  ): OptionPrice {
    const { underlyingPrice: S, strikePrice: K, timeToExpiration: T, riskFreeRate: r, volatility: sigma, optionType, dividendYield: q = 0 } = input

    const dt = T / steps
    const u = Math.exp(sigma * Math.sqrt(dt))
    const d = 1 / u
    const p = (Math.exp((r - q) * dt) - d) / (u - d)
    const discount = Math.exp(-r * dt)

    // Build binomial tree
    const tree: number[][] = []
    for (let i = 0; i <= steps; i++) {
      tree[i] = []
      for (let j = 0; j <= i; j++) {
        tree[i][j] = S * Math.pow(u, j) * Math.pow(d, i - j)
      }
    }

    // Calculate option values at expiration
    const optionValues: number[][] = []
    for (let i = 0; i <= steps; i++) {
      optionValues[i] = []
      for (let j = 0; j <= i; j++) {
        const stockPrice = tree[i][j]
        optionValues[i][j] = Math.max(0, optionType === 'CALL' ? stockPrice - K : K - stockPrice)
      }
    }

    // Work backwards through the tree
    for (let i = steps - 1; i >= 0; i--) {
      for (let j = 0; j <= i; j++) {
        optionValues[i][j] = discount * (p * optionValues[i + 1][j + 1] + (1 - p) * optionValues[i + 1][j])
        
        // Early exercise for American options
        const stockPrice = tree[i][j]
        const exerciseValue = Math.max(0, optionType === 'CALL' ? stockPrice - K : K - stockPrice)
        optionValues[i][j] = Math.max(optionValues[i][j], exerciseValue)
      }
    }

    const premium = optionValues[0][0]
    
    // Calculate Greeks using finite differences
    const greeks = this.calculateGreeks(input, premium, steps)

    return { premium, greeks }
  }

  private static calculateGreeks(input: OptionPricingInput, premium: number, steps: number): OptionGreeks {
    const epsilon = 0.01
    
    // Delta - change in option price for 1% change in underlying
    const upInput = { ...input, underlyingPrice: input.underlyingPrice * (1 + epsilon) }
    const downInput = { ...input, underlyingPrice: input.underlyingPrice * (1 - epsilon) }
    
    const upPrice = this.calculatePrice(upInput, steps).premium
    const downPrice = this.calculatePrice(downInput, steps).premium
    
    const delta = (upPrice - downPrice) / (2 * epsilon * input.underlyingPrice)
    
    // Gamma - change in delta for 1% change in underlying
    const upDelta = this.calculatePrice(upInput, steps).greeks.delta
    const downDelta = this.calculatePrice(downInput, steps).greeks.delta
    const gamma = (upDelta - downDelta) / (2 * epsilon * input.underlyingPrice)
    
    // Theta - change in option price for 1 day decrease in time
    const timeDecay = input.timeToExpiration - 1/365
    if (timeDecay > 0) {
      const thetaInput = { ...input, timeToExpiration: timeDecay }
      const thetaPrice = this.calculatePrice(thetaInput, steps).premium
      const theta = thetaPrice - premium
      return { delta, gamma, theta, vega: 0, rho: 0, impliedVolatility: input.volatility }
    }
    
    return { delta, gamma, theta: 0, vega: 0, rho: 0, impliedVolatility: input.volatility }
  }
}

export class MonteCarloModel {
  // Monte Carlo simulation for option pricing
  static calculatePrice(
    input: OptionPricingInput,
    simulations: number = 10000,
    timeSteps: number = 252
  ): OptionPrice {
    const { underlyingPrice: S, strikePrice: K, timeToExpiration: T, riskFreeRate: r, volatility: sigma, optionType, dividendYield: q = 0 } = input

    const dt = T / timeSteps
    const discount = Math.exp(-r * T)
    
    let sumPayoffs = 0
    const paths: number[][] = []

    // Generate paths
    for (let i = 0; i < simulations; i++) {
      const path: number[] = [S]
      let currentPrice = S
      
      for (let t = 1; t <= timeSteps; t++) {
        const z = this.gaussianRandom()
        currentPrice = currentPrice * Math.exp((r - q - 0.5 * sigma * sigma) * dt + sigma * Math.sqrt(dt) * z)
        path.push(currentPrice)
      }
      
      paths.push(path)
      
      // Calculate payoff
      const finalPrice = path[path.length - 1]
      const payoff = Math.max(0, optionType === 'CALL' ? finalPrice - K : K - finalPrice)
      sumPayoffs += payoff
    }

    const premium = discount * (sumPayoffs / simulations)
    
    // Calculate Greeks using pathwise derivatives
    const greeks = this.calculateGreeksFromPaths(paths, K, r, T, optionType, discount)
    
    return { premium, greeks }
  }

  private static gaussianRandom(): number {
    // Box-Muller transform
    const u1 = Math.random()
    const u2 = Math.random()
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
  }

  private static calculateGreeksFromPaths(
    paths: number[][],
    K: number,
    r: number,
    T: number,
    optionType: OptionType,
    discount: number
  ): OptionGreeks {
    let sumDelta = 0
    let sumGamma = 0
    let sumVega = 0
    
    const epsilon = 0.01
    
    for (const path of paths) {
      const finalPrice = path[path.length - 1]
      const payoff = Math.max(0, optionType === 'CALL' ? finalPrice - K : K - finalPrice)
      
      // Delta approximation
      if (finalPrice > K) {
        sumDelta += discount * (optionType === 'CALL' ? 1 : 0)
      }
      
      // Vega approximation (simplified)
      const payoffSensitivity = Math.abs(finalPrice - K) / finalPrice
      sumVega += discount * payoffSensitivity * payoff
    }
    
    const delta = sumDelta / paths.length
    const vega = sumVega / (paths.length * 100) // Convert to 1% change
    
    return {
      delta,
      gamma: 0, // Would require more complex calculation
      theta: 0,
      vega,
      rho: 0,
      impliedVolatility: 0.3 // Default value
    }
  }
}

export class OptionPricingEngine {
  static calculate(
    input: OptionPricingInput,
    model: 'black-scholes' | 'binomial' | 'monte-carlo' = 'black-scholes',
    modelParams?: { steps?: number; simulations?: number; timeSteps?: number }
  ): OptionPrice {
    switch (model) {
      case 'black-scholes':
        return BlackScholesModel.calculatePrice(input)
      case 'binomial':
        return BinomialModel.calculatePrice(input, modelParams?.steps || 100)
      case 'monte-carlo':
        return MonteCarloModel.calculatePrice(input, modelParams?.simulations || 10000, modelParams?.timeSteps || 252)
      default:
        throw new Error(`Unsupported pricing model: ${model}`)
    }
  }

  static calculateImpliedVolatility(
    marketPrice: number,
    S: number,
    K: number,
    T: number,
    r: number,
    optionType: OptionType,
    q: number = 0
  ): number {
    return BlackScholesModel.calculateImpliedVolatility(marketPrice, S, K, T, r, optionType, q)
  }

  static calculatePortfolioGreeks(positions: Array<{
    quantity: number
    optionType: OptionType
    pricingInput: OptionPricingInput
  }>): OptionGreeks {
    let totalDelta = 0
    let totalGamma = 0
    let totalTheta = 0
    let totalVega = 0
    let totalRho = 0
    let totalIV = 0

    for (const position of positions) {
      const price = BlackScholesModel.calculatePrice(position.pricingInput)
      const greeks = price.greeks
      
      totalDelta += position.quantity * greeks.delta
      totalGamma += position.quantity * greeks.gamma
      totalTheta += position.quantity * greeks.theta
      totalVega += position.quantity * greeks.vega
      totalRho += position.quantity * greeks.rho
      totalIV += position.quantity * greeks.impliedVolatility
    }

    return {
      delta: totalDelta,
      gamma: totalGamma,
      theta: totalTheta,
      vega: totalVega,
      rho: totalRho,
      impliedVolatility: totalIV / positions.length
    }
  }
}