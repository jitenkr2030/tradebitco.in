#!/bin/bash

# Production deployment script for Vercel
set -e

echo "🚀 Starting Vercel deployment process..."

# Check if Vercel CLI is installed
if ! command -v vercel &> /dev/null; then
    echo "❌ Vercel CLI is not installed. Installing..."
    npm install -g vercel
fi

# Check if user is logged in to Vercel
if ! vercel whoami &> /dev/null; then
    echo "🔐 Please log in to Vercel:"
    vercel login
fi

# Run pre-deployment checks
echo "🔍 Running pre-deployment checks..."

# Check environment variables
echo "📋 Checking environment variables..."
required_vars=(
    "NEXTAUTH_SECRET"
    "DATABASE_URL"
    "NODE_ENV"
)

for var in "${required_vars[@]}"; do
    if [ -z "${!var}" ]; then
        echo "❌ Required environment variable $var is not set"
        exit 1
    fi
done

# Run linting
echo "🔍 Running linting..."
npm run lint

# Run type checking
echo "🔍 Running type checking..."
npm run type-check

# Run tests
echo "🔍 Running tests..."
npm test

# Build the application
echo "🏗️  Building application..."
npm run build

# Deploy to Vercel
echo "🚀 Deploying to Vercel..."
if [ "$1" = "--prod" ]; then
    vercel --prod
else
    vercel
fi

echo "✅ Deployment completed successfully!"
echo "🌐 Your application is now deployed to Vercel"

# Run post-deployment health check
echo "🔍 Running post-deployment health check..."
sleep 10  # Wait for deployment to complete

# Get the deployment URL
DEPLOYMENT_URL=$(vercel ls | grep "Latest" | awk '{print $2}')
echo "📝 Deployment URL: $DEPLOYMENT_URL"

# Run health check
if [ -n "$DEPLOYMENT_URL" ]; then
    echo "🔍 Checking health endpoint..."
    HEALTH_RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" "$DEPLOYMENT_URL/api/health" || echo "000")
    
    if [ "$HEALTH_RESPONSE" = "200" ]; then
        echo "✅ Health check passed"
    else
        echo "⚠️  Health check failed with status code: $HEALTH_RESPONSE"
    fi
fi

echo "🎉 Deployment process completed!"