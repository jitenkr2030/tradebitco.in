import { PrismaClient } from '@prisma/client'

// Production-optimized Prisma client configuration
const prismaClientSingleton = () => {
  return new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
    // Connection pool settings for production
    datasources: {
      db: {
        url: process.env.DATABASE_URL,
      },
    },
    // Performance optimizations
    errorFormat: 'minimal',
    // Metrics and monitoring
    metrics: {
      emit: 'prometheus',
    },
  })
}

declare global {
  // eslint-disable-next-line no-var
  var prismaGlobal: undefined | ReturnType<typeof prismaClientSingleton>
}

export const prisma = globalThis.prismaGlobal ?? prismaClientSingleton()

if (process.env.NODE_ENV !== 'production') {
  globalThis.prismaGlobal = prisma
}

// Database health check function
export async function checkDatabaseHealth() {
  try {
    await prisma.$queryRaw`SELECT 1`
    return { status: 'healthy', timestamp: new Date().toISOString() }
  } catch (error) {
    console.error('Database health check failed:', error)
    return { 
      status: 'unhealthy', 
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString() 
    }
  }
}

// Connection pool management
export async function getConnectionPoolStats() {
  try {
    const stats = await prisma.$metrics.prometheus()
    return { status: 'success', stats }
  } catch (error) {
    console.error('Failed to get connection pool stats:', error)
    return { 
      status: 'error', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }
  }
}

// Graceful shutdown handler
export async function gracefulShutdown() {
  try {
    await prisma.$disconnect()
    console.log('Database connections closed gracefully')
  } catch (error) {
    console.error('Error during database shutdown:', error)
    process.exit(1)
  }
}

// Register graceful shutdown handlers
process.on('SIGTERM', gracefulShutdown)
process.on('SIGINT', gracefulShutdown)