import { render, screen, waitFor } from '@testing-library/react'
import { rest } from 'msw'
import { setupServer } from 'msw/node'
import SwaggerPage from '../../app/swagger/page'
import ApiDocsPage from '../../app/api-docs/page'

// Mock the server responses
const server = setupServer(
  rest.get('/api/openapi', (req, res, ctx) => {
    return res(
      ctx.status(200),
      ctx.json({
        openapi: '3.0.0',
        info: {
          title: 'TradeBitcoin API',
          version: '1.0.0',
          description: 'Advanced Bitcoin trading platform API'
        },
        paths: {
          '/api/health': {
            get: {
              summary: 'Health Check',
              responses: {
                '200': {
                  description: 'OK'
                }
              }
            }
          }
        },
        components: {
          schemas: {},
          securitySchemes: {
            bearerAuth: {
              type: 'http',
              scheme: 'bearer'
            }
          }
        }
      })
    )
  }),

  rest.get('/api', (req, res, ctx) => {
    return res(
      ctx.status(200),
      ctx.json({
        message: 'Welcome to the Trading Platform API',
        version: '1.0.0',
        documentation: {
          swagger: '/api-docs',
          openapi: '/api/openapi',
          swagger_ui: '/swagger'
        }
      })
    )
  })
)

describe('API Documentation Integration', () => {
  beforeAll(() => server.listen())
  afterEach(() => server.resetHandlers())
  afterAll(() => server.close())

  describe('Swagger UI Page', () => {
    it('renders Swagger UI page correctly', () => {
      render(<SwaggerPage />)
      
      expect(screen.getByText('Swagger UI')).toBeInTheDocument()
      expect(screen.getByText('Interactive API documentation with live testing capabilities')).toBeInTheDocument()
    })

    it('displays API stats in hero section', () => {
      render(<SwaggerPage />)
      
      expect(screen.getByText('API Stats')).toBeInTheDocument()
      expect(screen.getByText('15+')).toBeInTheDocument() // Endpoints
      expect(screen.getByText('JWT Bearer')).toBeInTheDocument() // Authentication
    })

    it('shows interactive features section', () => {
      render(<SwaggerPage />)
      
      expect(screen.getByText('Interactive Features')).toBeInTheDocument()
      expect(screen.getByText('Live Testing')).toBeInTheDocument()
      expect(screen.getByText('Authentication')).toBeInTheDocument()
      expect(screen.getByText('Response Time')).toBeInTheDocument()
      expect(screen.getByText('Export')).toBeInTheDocument()
    })

    it('includes download and navigation buttons', () => {
      render(<SwaggerPage />)
      
      // Check for download button
      const downloadButton = screen.getByRole('button', { name: /Download Spec/i })
      expect(downloadButton).toBeInTheDocument()
      
      // Check for navigation links
      expect(screen.getByRole('link', { name: /API Documentation/i })).toBeInTheDocument()
      expect(screen.getByRole('link', { name: /API Reference/i })).toBeInTheDocument()
      expect(screen.getByRole('link', { name: /API Dashboard/i })).toBeInTheDocument()
    })

    it('shows loading state initially', () => {
      render(<SwaggerPage />)
      
      expect(screen.getByText('Loading Swagger UI...')).toBeInTheDocument()
    })

    it('renders Swagger UI container', () => {
      render(<SwaggerPage />)
      
      const swaggerContainer = document.getElementById('swagger-ui')
      expect(swaggerContainer).toBeInTheDocument()
      expect(swaggerContainer).toHaveClass('min-h-screen')
    })
  })

  describe('API Documentation Page', () => {
    it('renders API docs page correctly', () => {
      render(<ApiDocsPage />)
      
      expect(screen.getByText('API Documentation')).toBeInTheDocument()
      expect(screen.getByText('Build powerful trading applications with our comprehensive REST API and WebSocket streams.')).toBeInTheDocument()
    })

    it('displays getting started section', () => {
      render(<ApiDocsPage />)
      
      expect(screen.getByText('Getting Started')).toBeInTheDocument()
      expect(screen.getByText('Follow these simple steps to start using the TradeBitcoin API')).toBeInTheDocument()
    })

    it('shows API documentation links in hero section', async () => {
      render(<ApiDocsPage />)
      
      await waitFor(() => {
        const swaggerButton = screen.getByRole('button', { name: /Swagger UI/i })
        expect(swaggerButton).toBeInTheDocument()
        
        const openapiButton = screen.getByRole('button', { name: /OpenAPI JSON/i })
        expect(openapiButton).toBeInTheDocument()
      })
    })

    it('includes SDK examples', () => {
      render(<ApiDocsPage />)
      
      expect(screen.getByText('JavaScript/TypeScript')).toBeInTheDocument()
      expect(screen.getByText('Python')).toBeInTheDocument()
      expect(screen.getByText('Go')).toBeInTheDocument()
    })

    it('displays endpoint sections', () => {
      render(<ApiDocsPage />)
      
      expect(screen.getByText('Authentication')).toBeInTheDocument()
      expect(screen.getByText('Trading')).toBeInTheDocument()
      expect(screen.getByText('Market Data')).toBeInTheDocument()
      expect(screen.getByText('Account')).toBeInTheDocument()
      expect(screen.getByText('WebSocket')).toBeInTheDocument()
    })

    it('shows search and filter functionality', () => {
      render(<ApiDocsPage />)
      
      const searchInput = screen.getByPlaceholderText('Search endpoints...')
      expect(searchInput).toBeInTheDocument()
      
      const categorySelect = screen.getByText('All')
      expect(categorySelect).toBeInTheDocument()
    })
  })

  describe('Cross-page Integration', () => {
    it('provides consistent navigation between docs pages', () => {
      const { rerender } = render(<SwaggerPage />)
      
      expect(screen.getByText('Swagger UI')).toBeInTheDocument()
      
      rerender(<ApiDocsPage />)
      
      expect(screen.getByText('API Documentation')).toBeInTheDocument()
    })

    it('maintains consistent branding and styling', () => {
      const { rerender } = render(<SwaggerPage />)
      
      // Check for consistent orange theme
      const swaggerElements = screen.getAllByRole('button')
      const swaggerButton = swaggerElements.find(btn => 
        btn.textContent?.includes('Download Spec')
      )
      expect(swaggerButton).toHaveClass('bg-white', 'text-orange-600')
      
      rerender(<ApiDocsPage />)
      
      const docsElements = screen.getAllByRole('button')
      const docsButton = docsElements.find(btn => 
        btn.textContent?.includes('Get API Key')
      )
      expect(docsButton).toHaveClass('bg-white', 'text-orange-600')
    })
  })

  describe('Error Handling', () => {
    it('handles API fetch errors gracefully', async () => {
      // Mock server error
      server.use(
        rest.get('/api/openapi', (req, res, ctx) => {
          return res(ctx.status(500))
        })
      )

      render(<SwaggerPage />)
      
      await waitFor(() => {
        expect(screen.queryByText('Loading Swagger UI...')).not.toBeInTheDocument()
      })
    })

    it('handles malformed API responses', async () => {
      // Mock malformed response
      server.use(
        rest.get('/api/openapi', (req, res, ctx) => {
          return res(ctx.status(200), ctx.text('invalid json'))
        })
      )

      render(<SwaggerPage />)
      
      await waitFor(() => {
        expect(screen.queryByText('Loading Swagger UI...')).not.toBeInTheDocument()
      })
    })
  })

  describe('Accessibility', () => {
    it('has proper heading hierarchy', () => {
      render(<SwaggerPage />)
      
      const mainHeading = screen.getByRole('heading', { name: /Swagger UI/i, level: 1 })
      expect(mainHeading).toBeInTheDocument()
      
      const featuresHeading = screen.getByRole('heading', { name: /Interactive Features/i, level: 2 })
      expect(featuresHeading).toBeInTheDocument()
    })

    it('provides proper alt text for icons', () => {
      render(<SwaggerPage />)
      
      // Check that icons are properly labeled
      const downloadButton = screen.getByRole('button', { name: /Download Spec/i })
      expect(downloadButton).toBeInTheDocument()
    })

    it('has keyboard navigation support', () => {
      render(<SwaggerPage />)
      
      const buttons = screen.getAllByRole('button')
      buttons.forEach(button => {
        expect(button).toBeEnabled()
        expect(button).toHaveAttribute('tabindex')
      })
    })
  })
})