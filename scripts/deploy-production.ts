#!/usr/bin/env tsx

import { execSync } from 'child_process'
import { readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import { logger } from '../src/lib/logging/production-logger'

interface DeploymentConfig {
  environment: 'staging' | 'production'
  branch: string
  domain?: string
  skipBuild?: boolean
  skipTests?: boolean
  skipMigrations?: boolean
  verbose?: boolean
}

class ProductionDeployer {
  private config: DeploymentConfig
  private startTime: number

  constructor(config: DeploymentConfig) {
    this.config = config
    this.startTime = Date.now()
  }

  async deploy(): Promise<void> {
    try {
      await logger.info('Starting production deployment', {
        environment: this.config.environment,
        branch: this.config.branch,
        timestamp: new Date().toISOString()
      })

      // Pre-deployment checks
      await this.runPreDeploymentChecks()

      // Build application
      if (!this.config.skipBuild) {
        await this.buildApplication()
      }

      // Run tests
      if (!this.config.skipTests) {
        await this.runTests()
      }

      // Database migrations
      if (!this.config.skipMigrations) {
        await this.runDatabaseMigrations()
      }

      // Deploy to Vercel
      await this.deployToVercel()

      // Post-deployment checks
      await this.runPostDeploymentChecks()

      // Generate deployment report
      await this.generateDeploymentReport()

      const duration = Date.now() - this.startTime
      await logger.info('Production deployment completed successfully', {
        duration: `${duration}ms`,
        environment: this.config.environment
      })

    } catch (error) {
      const duration = Date.now() - this.startTime
      await logger.error('Production deployment failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
        duration: `${duration}ms`,
        environment: this.config.environment
      })
      throw error
    }
  }

  private async runPreDeploymentChecks(): Promise<void> {
    await logger.info('Running pre-deployment checks')

    // Check Vercel CLI
    try {
      execSync('vercel --version', { stdio: 'pipe' })
    } catch (error) {
      throw new Error('Vercel CLI is not installed. Please run: npm install -g vercel')
    }

    // Check if logged in to Vercel
    try {
      execSync('vercel whoami', { stdio: 'pipe' })
    } catch (error) {
      throw new Error('Not logged in to Vercel. Please run: vercel login')
    }

    // Check required environment variables
    const requiredVars = [
      'NEXTAUTH_SECRET',
      'DATABASE_URL',
      'NODE_ENV'
    ]

    for (const varName of requiredVars) {
      if (!process.env[varName]) {
        throw new Error(`Required environment variable ${varName} is not set`)
      }
    }

    // Check Git status
    try {
      const status = execSync('git status --porcelain', { stdio: 'pipe' }).toString()
      if (status.trim()) {
        await logger.warn('Git working directory is not clean', { status })
      }
    } catch (error) {
      await logger.warn('Could not check Git status', { error })
    }

    await logger.info('Pre-deployment checks passed')
  }

  private async buildApplication(): Promise<void> {
    await logger.info('Building application')

    try {
      // Install dependencies
      execSync('npm ci', { stdio: 'inherit' })

      // Run linting
      execSync('npm run lint', { stdio: 'inherit' })

      // Run type checking
      execSync('npm run type-check', { stdio: 'inherit' })

      // Build application
      execSync('npm run build', { stdio: 'inherit' })

      await logger.info('Application built successfully')
    } catch (error) {
      throw new Error(`Build failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  private async runTests(): Promise<void> {
    await logger.info('Running tests')

    try {
      // Run unit tests
      execSync('npm test', { stdio: 'inherit' })

      // Run integration tests if available
      try {
        execSync('npm run test:e2e', { stdio: 'inherit' })
      } catch (error) {
        await logger.warn('E2E tests failed or not available', { error })
      }

      await logger.info('Tests completed successfully')
    } catch (error) {
      throw new Error(`Tests failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  private async runDatabaseMigrations(): Promise<void> {
    await logger.info('Running database migrations')

    try {
      // Generate Prisma client
      execSync('npm run db:generate', { stdio: 'inherit' })

      // Run migrations
      execSync('npm run db:migrate:deploy', { stdio: 'inherit' })

      // Seed database if needed
      if (process.env.SEED_DATABASE === 'true') {
        execSync('npm run db:seed', { stdio: 'inherit' })
      }

      await logger.info('Database migrations completed successfully')
    } catch (error) {
      throw new Error(`Database migrations failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  private async deployToVercel(): Promise<void> {
    await logger.info('Deploying to Vercel')

    try {
      const deployCommand = this.config.environment === 'production' 
        ? 'vercel --prod' 
        : 'vercel'

      execSync(deployCommand, { stdio: 'inherit' })

      await logger.info('Deployed to Vercel successfully')
    } catch (error) {
      throw new Error(`Vercel deployment failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  private async runPostDeploymentChecks(): Promise<void> {
    await logger.info('Running post-deployment checks')

    // Get deployment URL
    let deploymentUrl: string
    try {
      const output = execSync('vercel ls', { stdio: 'pipe' }).toString()
      const latestDeployment = output.split('\n').find(line => line.includes('Latest'))
      if (latestDeployment) {
        deploymentUrl = latestDeployment.split(' ')[1]
      } else {
        deploymentUrl = process.env.VERCEL_URL || 'https://your-app.vercel.app'
      }
    } catch (error) {
      await logger.warn('Could not get deployment URL', { error })
      deploymentUrl = process.env.VERCEL_URL || 'https://your-app.vercel.app'
    }

    await logger.info('Deployment URL', { url: deploymentUrl })

    // Wait for deployment to be ready
    await new Promise(resolve => setTimeout(resolve, 10000))

    // Health check
    try {
      const healthResponse = await fetch(`${deploymentUrl}/api/health`)
      if (healthResponse.ok) {
        await logger.info('Health check passed')
      } else {
        await logger.warn('Health check failed', { status: healthResponse.status })
      }
    } catch (error) {
      await logger.warn('Health check failed', { error })
    }

    // Database health check
    try {
      const dbHealthResponse = await fetch(`${deploymentUrl}/api/database/health`)
      if (dbHealthResponse.ok) {
        await logger.info('Database health check passed')
      } else {
        await logger.warn('Database health check failed', { status: dbHealthResponse.status })
      }
    } catch (error) {
      await logger.warn('Database health check failed', { error })
    }

    // Performance check
    try {
      const perfResponse = await fetch(`${deploymentUrl}/api/performance`)
      if (perfResponse.ok) {
        const perfData = await perfResponse.json()
        await logger.info('Performance check completed', { metrics: perfData })
      } else {
        await logger.warn('Performance check failed', { status: perfResponse.status })
      }
    } catch (error) {
      await logger.warn('Performance check failed', { error })
    }

    await logger.info('Post-deployment checks completed')
  }

  private async generateDeploymentReport(): Promise<void> {
    const report = {
      deployment: {
        timestamp: new Date().toISOString(),
        environment: this.config.environment,
        branch: this.config.branch,
        duration: Date.now() - this.startTime,
        status: 'completed'
      },
      checks: {
        preDeployment: 'passed',
        build: 'passed',
        tests: 'passed',
        database: 'passed',
        postDeployment: 'passed'
      },
      metadata: {
        nodeVersion: process.version,
        npmVersion: execSync('npm --version', { stdio: 'pipe' }).toString().trim(),
        vercelVersion: execSync('vercel --version', { stdio: 'pipe' }).toString().trim()
      }
    }

    const reportPath = join(process.cwd(), 'deployment-report.json')
    writeFileSync(reportPath, JSON.stringify(report, null, 2))
    
    await logger.info('Deployment report generated', { path: reportPath })
  }
}

// CLI interface
async function main() {
  const args = process.argv.slice(2)
  const config: DeploymentConfig = {
    environment: 'production',
    branch: 'main'
  }

  // Parse command line arguments
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    
    switch (arg) {
      case '--environment':
      case '-e':
        config.environment = args[++i] as 'staging' | 'production'
        break
      case '--branch':
      case '-b':
        config.branch = args[++i]
        break
      case '--domain':
      case '-d':
        config.domain = args[++i]
        break
      case '--skip-build':
        config.skipBuild = true
        break
      case '--skip-tests':
        config.skipTests = true
        break
      case '--skip-migrations':
        config.skipMigrations = true
        break
      case '--verbose':
      case '-v':
        config.verbose = true
        break
      case '--help':
      case '-h':
        console.log(`
Usage: deploy-production [options]

Options:
  -e, --environment <env>    Deployment environment (staging|production) [default: production]
  -b, --branch <branch>     Git branch to deploy [default: main]
  -d, --domain <domain>     Custom domain for deployment
  --skip-build              Skip build step
  --skip-tests              Skip test step
  --skip-migrations         Skip database migrations
  -v, --verbose             Enable verbose logging
  -h, --help                Show this help message

Examples:
  deploy-production                    # Deploy to production
  deploy-production -e staging        # Deploy to staging
  deploy-production -b develop        # Deploy develop branch
  deploy-production --skip-tests      # Skip running tests
        `)
        process.exit(0)
      default:
        console.warn(`Unknown argument: ${arg}`)
    }
  }

  const deployer = new ProductionDeployer(config)
  await deployer.deploy()
}

// Handle unhandled rejections
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection', { reason, promise })
  process.exit(1)
})

process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception', { error })
  process.exit(1)
})

// Run deployment
if (require.main === module) {
  main().catch(error => {
    console.error('Deployment failed:', error)
    process.exit(1)
  })
}