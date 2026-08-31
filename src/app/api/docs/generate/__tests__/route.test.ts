import { NextRequest } from 'next/server'
import { GET, OPTIONS } from '../route'

// Mock the documentation generator
jest.mock('@/lib/api-docs-generator', () => ({
  ApiDocumentationGenerator: {
    generateAllDocumentation: jest.fn(() => ({
      openapi: {
        openapi: '3.0.0',
        info: { title: 'Test API', version: '1.0.0' }
      },
      postman: {
        info: { name: 'Test Collection' }
      },
      markdown: '# Test Documentation\n\nThis is a test.',
      html: '<!DOCTYPE html><html><head><title>Test</title></head><body><h1>Test</h1></body></html>'
    }))
  }
}))

describe('Documentation Generator API', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('returns available formats when no format specified', async () => {
    const request = new NextRequest('http://localhost:3000/api/docs/generate', {
      method: 'GET'
    })
    const response = await GET(request)
    
    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe('application/json')
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*')
    
    const data = await response.json()
    expect(data).toHaveProperty('openapi', '/api/docs/generate?format=openapi')
    expect(data).toHaveProperty('postman', '/api/docs/generate?format=postman')
    expect(data).toHaveProperty('markdown', '/api/docs/generate?format=markdown')
    expect(data).toHaveProperty('html', '/api/docs/generate?format=html')
  })

  it('returns OpenAPI format when requested', async () => {
    const request = new NextRequest('http://localhost:3000/api/docs/generate?format=openapi', {
      method: 'GET'
    })
    const response = await GET(request)
    
    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe('application/json')
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*')
    
    const data = await response.json()
    expect(data).toHaveProperty('openapi', '3.0.0')
    expect(data.info).toHaveProperty('title', 'Test API')
  })

  it('returns Postman format when requested', async () => {
    const request = new NextRequest('http://localhost:3000/api/docs/generate?format=postman', {
      method: 'GET'
    })
    const response = await GET(request)
    
    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe('application/json')
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*')
    
    const data = await response.json()
    expect(data).toHaveProperty('info')
    expect(data.info).toHaveProperty('name', 'Test Collection')
  })

  it('returns Markdown format when requested', async () => {
    const request = new NextRequest('http://localhost:3000/api/docs/generate?format=markdown', {
      method: 'GET'
    })
    const response = await GET(request)
    
    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe('text/markdown')
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*')
    
    const text = await response.text()
    expect(text).toContain('# Test Documentation')
    expect(text).toContain('This is a test.')
  })

  it('returns HTML format when requested', async () => {
    const request = new NextRequest('http://localhost:3000/api/docs/generate?format=html', {
      method: 'GET'
    })
    const response = await GET(request)
    
    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe('text/html')
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*')
    
    const text = await response.text()
    expect(text).toContain('<!DOCTYPE html>')
    expect(text).toContain('<title>Test</title>')
    expect(text).toContain('<h1>Test</h1>')
  })

  it('handles CORS headers correctly', async () => {
    const request = new NextRequest('http://localhost:3000/api/docs/generate', {
      method: 'GET'
    })
    const response = await GET(request)
    
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*')
    expect(response.headers.get('Access-Control-Allow-Methods')).toBe('GET, POST, PUT, DELETE, OPTIONS')
    expect(response.headers.get('Access-Control-Allow-Headers')).toBe('Content-Type, Authorization')
  })

  it('handles OPTIONS request for CORS', async () => {
    const response = await OPTIONS()
    
    expect(response.status).toBe(200)
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*')
    expect(response.headers.get('Access-Control-Allow-Methods')).toBe('GET, POST, PUT, DELETE, OPTIONS')
    expect(response.headers.get('Access-Control-Allow-Headers')).toBe('Content-Type, Authorization')
  })

  it('returns 500 error when documentation generation fails', async () => {
    // Mock the generator to throw an error
    const { ApiDocumentationGenerator } = await import('@/lib/api-docs-generator')
    jest.mocked(ApiDocumentationGenerator.generateAllDocumentation).mockImplementationOnce(() => {
      throw new Error('Generation failed')
    })

    const request = new NextRequest('http://localhost:3000/api/docs/generate', {
      method: 'GET'
    })
    const response = await GET(request)
    
    expect(response.status).toBe(500)
    
    const data = await response.json()
    expect(data).toHaveProperty('error', 'Failed to generate documentation')
  })

  it('handles invalid format parameter gracefully', async () => {
    const request = new NextRequest('http://localhost:3000/api/docs/generate?format=invalid', {
      method: 'GET'
    })
    const response = await GET(request)
    
    // Should default to JSON response with available formats
    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe('application/json')
    
    const data = await response.json()
    expect(data).toHaveProperty('openapi')
    expect(data).toHaveProperty('postman')
    expect(data).toHaveProperty('markdown')
    expect(data).toHaveProperty('html')
  })

  it('passes request URL to documentation generator', async () => {
    const request = new NextRequest('https://custom-domain.com/api/docs/generate?format=openapi', {
      method: 'GET'
    })
    
    await GET(request)
    
    // Verify that the generator was called with the request
    const { ApiDocumentationGenerator } = await import('@/lib/api-docs-generator')
    expect(ApiDocumentationGenerator.generateAllDocumentation).toHaveBeenCalledWith(
      expect.objectContaining({
        url: expect.stringContaining('custom-domain.com')
      })
    )
  })
})