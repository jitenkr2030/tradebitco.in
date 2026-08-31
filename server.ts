// server.ts - Next.js Standalone Server for Production
import { createServer } from 'http';
import next from 'next';
import { parse } from 'url';

const dev = process.env.NODE_ENV !== 'production';
const port = process.env.PORT || 3000;
const hostname = '0.0.0.0';

// Production optimizations
async function createCustomServer() {
  try {
    // Create Next.js app with production optimizations
    const nextApp = next({ 
      dev,
      dir: process.cwd(),
      conf: {
        // Production-specific configurations
        compress: true,
        poweredByHeader: false,
        generateEtags: false,
        httpAgentOptions: {
          keepAlive: true,
        },
        experimental: {
          serverComponentsExternalPackages: [],
        },
      }
    });

    await nextApp.prepare();
    const handle = nextApp.getRequestHandler();

    // Create HTTP server with optimizations
    const server = createServer(async (req, res) => {
      try {
        // Parse URL
        const parsedUrl = parse(req.url!, true);
        
        // Add security headers
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('X-Frame-Options', 'DENY');
        res.setHeader('X-XSS-Protection', '1; mode=block');
        res.setHeader('Referrer-Policy', 'origin-when-cross-origin');
        
        // Handle CORS for API routes
        if (req.url?.startsWith('/api/')) {
          res.setHeader('Access-Control-Allow-Origin', '*');
          res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
          res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
          
          if (req.method === 'OPTIONS') {
            res.writeHead(200);
            res.end();
            return;
          }
        }

        // Handle the request
        await handle(req, res, parsedUrl);
      } catch (err) {
        console.error('Error handling request:', err);
        
        // Send appropriate error response
        if (!res.headersSent) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({
            error: 'Internal Server Error',
            message: dev ? (err instanceof Error ? err.message : 'Unknown error') : 'Something went wrong'
          }));
        }
      }
    });

    // Handle server errors gracefully
    server.on('error', (err) => {
      console.error('Server error:', err);
    });

    // Handle uncaught exceptions
    process.on('uncaughtException', (err) => {
      console.error('Uncaught Exception:', err);
      // In production, you might want to restart the server
      if (!dev) {
        process.exit(1);
      }
    });

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (reason, promise) => {
      console.error('Unhandled Rejection at:', promise, 'reason:', reason);
      // In production, you might want to restart the server
      if (!dev) {
        process.exit(1);
      }
    });

    // Graceful shutdown
    const gracefulShutdown = () => {
      console.log('Received shutdown signal, closing server...');
      server.close(() => {
        console.log('Server closed');
        process.exit(0);
      });
      
      // Force close after 10 seconds
      setTimeout(() => {
        console.error('Forcing server close');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', gracefulShutdown);
    process.on('SIGINT', gracefulShutdown);

    // Start the server
    server.listen(port, () => {
      console.log(`> Server ready on http://${hostname}:${port}`);
      console.log(`> Environment: ${dev ? 'development' : 'production'}`);
    });

  } catch (err) {
    console.error('Server startup error:', err);
    process.exit(1);
  }
}

// Start the server
createCustomServer();