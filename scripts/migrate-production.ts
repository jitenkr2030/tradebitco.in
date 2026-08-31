#!/usr/bin/env tsx

import { execSync } from 'child_process'
import { PrismaClient } from '@prisma/client'
import { checkDatabaseHealth } from '../src/lib/database/production-config'

const prisma = new PrismaClient()

async function main() {
  console.log('🚀 Starting production database migration...')
  
  try {
    // Check database health first
    console.log('📊 Checking database health...')
    const health = await checkDatabaseHealth()
    if (health.status !== 'healthy') {
      throw new Error(`Database is not healthy: ${health.error}`)
    }
    console.log('✅ Database is healthy')

    // Generate Prisma client
    console.log('🔧 Generating Prisma client...')
    execSync('npx prisma generate', { stdio: 'inherit' })
    console.log('✅ Prisma client generated')

    // Run migrations
    console.log('🔄 Running database migrations...')
    execSync('npx prisma migrate deploy', { stdio: 'inherit' })
    console.log('✅ Database migrations completed')

    // Seed database if needed
    if (process.env.SEED_DATABASE === 'true') {
      console.log('🌱 Seeding database...')
      execSync('npx tsx prisma/seed.ts', { stdio: 'inherit' })
      console.log('✅ Database seeded')
    }

    // Verify database schema
    console.log('🔍 Verifying database schema...')
    await prisma.$queryRaw`SELECT name FROM sqlite_master WHERE type='table'`
    console.log('✅ Database schema verified')

    console.log('🎉 Production database migration completed successfully!')
    
  } catch (error) {
    console.error('❌ Migration failed:', error)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

main()