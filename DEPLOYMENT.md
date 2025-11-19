# Vercel Deployment Guide

This guide provides comprehensive instructions for deploying the TradeBitcoin application to Vercel.

## Prerequisites

Before deploying, ensure you have:

1. **Vercel Account**: Sign up at [vercel.com](https://vercel.com)
2. **Vercel CLI**: Install globally with `npm install -g vercel`
3. **GitHub Repository**: Your code should be in a GitHub repository
4. **Environment Variables**: All required environment variables configured

## Environment Variables

### Required Variables

```bash
# Application Configuration
NEXTAUTH_SECRET=your-secure-secret-here
NEXTAUTH_URL=https://your-app.vercel.app

# Database Configuration
DATABASE_URL=your-production-database-url

# Production Environment
NODE_ENV=production
PORT=3000
```

### Optional Variables

```bash
# AI SDK Configuration
ZAI_API_KEY=your-z-ai-api-key

# Stripe Configuration (for payments)
STRIPE_PUBLISHABLE_KEY=pk_test_your-stripe-publishable-key
STRIPE_SECRET_KEY=sk_test_your-stripe-secret-key
STRIPE_WEBHOOK_SECRET=whsec_your-webhook-secret

# Exchange API Keys
BINANCE_API_KEY=your-binance-api-key
BINANCE_API_SECRET=your-binance-api-secret

# Email Configuration
EMAIL_SERVER_HOST=smtp.gmail.com
EMAIL_SERVER_PORT=587
EMAIL_SERVER_USER=your-email@gmail.com
EMAIL_SERVER_PASSWORD=your-app-password
EMAIL_FROM=noreply@yourdomain.com

# Monitoring and Analytics
SENTRY_DSN=your-sentry-dsn-here
GOOGLE_ANALYTICS_ID=your-ga-id-here
```

## Deployment Methods

### Method 1: Vercel CLI (Recommended)

1. **Install Vercel CLI**:
   ```bash
   npm install -g vercel
   ```

2. **Login to Vercel**:
   ```bash
   vercel login
   ```

3. **Run Deployment Script**:
   ```bash
   # For preview deployment
   ./scripts/deploy-vercel.sh
   
   # For production deployment
   ./scripts/deploy-vercel.sh --prod
   ```

### Method 2: GitHub Integration

1. **Connect GitHub Repository**:
   - Go to your Vercel dashboard
   - Click "New Project"
   - Select your GitHub repository
   - Click "Import"

2. **Configure Environment Variables**:
   - In your Vercel project dashboard
   - Go to "Settings" → "Environment Variables"
   - Add all required environment variables

3. **Configure Build Settings**:
   - Build Command: `npm run build`
   - Output Directory: `.next`
   - Install Command: `npm install`

4. **Deploy**:
   - Vercel will automatically deploy on every push to the main branch
   - Preview deployments are created for every branch

### Method 3: Manual Deployment

1. **Build the Application**:
   ```bash
   npm install
   npm run build
   ```

2. **Deploy with Vercel CLI**:
   ```bash
   vercel --prod
   ```

## Database Setup

### Production Database Configuration

For production, you should use a managed database service:

1. **SQLite for Development**: Good for development and small projects
2. **PostgreSQL for Production**: Recommended for production deployments
3. **MySQL Alternative**: Another production-ready option

### Database Migration

Run migrations before deployment:

```bash
# Generate Prisma client
npm run db:generate

# Run migrations
npm run db:migrate:deploy

# Seed database (optional)
npm run db:seed
```

## Security Configuration

### Environment Security

1. **Use Vercel Environment Variables**:
   - Never commit secrets to version control
   - Use Vercel's environment variable management
   - Rotate secrets regularly

2. **CORS Configuration**:
   - Configure allowed origins in your application
   - Use environment-specific CORS settings

3. **Rate Limiting**:
   - Implement rate limiting for API endpoints
   - Use Vercel's built-in rate limiting or custom middleware

### SSL/HTTPS

Vercel automatically provides:
- Free SSL certificates
- Automatic HTTPS redirection
- HSTS headers

## Performance Optimization

### Build Optimization

The application is already optimized for Vercel:

- **Static Site Generation (SSG)**: Where possible
- **Server-Side Rendering (SSR)**: For dynamic content
- **Incremental Static Regeneration (ISR)**: For semi-static content
- **Image Optimization**: Automatic image optimization
- **Code Splitting**: Automatic code splitting

### Caching Strategy

Vercel provides:
- **Edge Caching**: Automatic caching at edge locations
- **CDN**: Global content delivery network
- **Browser Caching**: Optimized cache headers

### Monitoring

Set up monitoring:
- **Vercel Analytics**: Built-in performance monitoring
- **Error Tracking**: Integrated with Sentry or similar services
- **Uptime Monitoring**: Regular health checks

## Post-Deployment Checklist

### Immediate Checks

1. **Health Check**:
   ```bash
   curl https://your-app.vercel.app/api/health
   ```

2. **Database Connectivity**:
   ```bash
   curl https://your-app.vercel.app/api/database/health
   ```

3. **Authentication Flow**:
   - Test login/logout functionality
   - Verify OAuth providers work

4. **Core Features**:
   - Test trading interface
   - Verify bot functionality
   - Check portfolio display

### Performance Monitoring

1. **Load Testing**:
   - Use tools like k6 or Artillery
   - Test under simulated traffic

2. **Error Monitoring**:
   - Set up error tracking
   - Monitor error rates

3. **Performance Metrics**:
   - Monitor Core Web Vitals
   - Track API response times

### Security Audit

1. **Security Headers**:
   ```bash
   curl -I https://your-app.vercel.app
   ```

2. **Dependency Scanning**:
   ```bash
   npm audit
   ```

3. **Access Control**:
   - Verify user permissions
   - Test role-based access

## Troubleshooting

### Common Issues

1. **Build Failures**:
   - Check Node.js version compatibility
   - Verify all dependencies are installed
   - Review build logs for specific errors

2. **Environment Variables**:
   - Ensure all required variables are set
   - Check for typos in variable names
   - Verify variable values are correct

3. **Database Connection**:
   - Check database URL format
   - Verify database credentials
   - Ensure database is accessible from Vercel

4. **Authentication Issues**:
   - Verify NEXTAUTH_SECRET is set
   - Check callback URLs
   - Ensure OAuth provider credentials are correct

### Debugging Steps

1. **Check Deployment Logs**:
   - Vercel dashboard → Your project → Deployments → View logs

2. **Local Testing**:
   - Test locally with production environment variables
   - Use `npm run build && npm start`

3. **Rollback**:
   ```bash
   vercel rollback
   ```

## Maintenance

### Regular Updates

1. **Dependency Updates**:
   ```bash
   npm update
   npm audit fix
   ```

2. **Security Updates**:
   - Monitor security advisories
   - Update dependencies promptly

3. **Database Maintenance**:
   - Regular backups
   - Performance optimization
   - Schema updates

### Monitoring

1. **Performance Monitoring**:
   - Track Core Web Vitals
   - Monitor API response times
   - Check error rates

2. **User Analytics**:
   - Track user behavior
   - Monitor feature usage
   - Analyze conversion metrics

## Support

### Resources

- [Vercel Documentation](https://vercel.com/docs)
- [Next.js Documentation](https://nextjs.org/docs)
- [Prisma Documentation](https://www.prisma.io/docs)
- [NextAuth.js Documentation](https://next-auth.js.org/)

### Getting Help

1. **Vercel Support**: [support.vercel.com](https://support.vercel.com)
2. **Community Forums**: Join relevant communities
3. **Issue Tracking**: Use GitHub issues for bug reports

## Conclusion

This deployment guide covers all aspects of deploying the TradeBitcoin application to Vercel. Following these steps will ensure a smooth, secure, and performant deployment process.

Remember to:
- Test thoroughly before production deployment
- Monitor performance and security post-deployment
- Keep dependencies updated
- Maintain regular backups

Happy trading! 🚀