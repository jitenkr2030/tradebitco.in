import { NextRequest } from 'next/server'
import { GET } from '../route'

// Mock the OpenAPI spec generator
jest.mock('@/lib/openapi-spec', () => ({
  getOpenApiSpec: jest.fn(() => ({
    openapi: '3.0.0',
    info: {
      title: 'TradeBitcoin API',
      version: '1.0.0',
      description: 'Test API'
    },
    paths: {},
    components: {
      schemas: {},
      securitySchemes: {}
    }
  }))
}))

describe('OpenAPI API', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('returns OpenAPI specification with correct structure', async () => {
    const request = new NextRequest('http://localhost:3000/api/openapi', {
      method: 'GET'
    })
    const response = await GET(request)
    
    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe('application/json')
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*')
    
    const data = await response.json()
    expect(data).toHaveProperty('openapi', '3.0.0')
    expect(data).toHaveProperty('info')
    expect(data).toHaveProperty('paths')
    expect(data).toHaveProperty('components')
  })

  it('includes required OpenAPI fields', async () => {
    const request = new NextRequest('http://localhost:3000/api/openapi', {
      method: 'GET'
    })
    const response = await GET(request)
    const data = await response.json()
    
    // Check required OpenAPI 3.0 fields
    expect(data.openapi).toMatch(/^3\.\d+\.\d+$/)
    expect(data.info).toHaveProperty('title')
    expect(data.info).toHaveProperty('version')
    expect(data.info).toHaveProperty('description')
    expect(data.paths).toBeInstanceOf(Object)
    expect(data.components).toBeInstanceOf(Object)
  })

  it('handles CORS headers correctly', async () => {
    const request = new NextRequest('http://localhost:3000/api/openapi', {
      method: 'GET'
    })
    const response = await GET(request)
    
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*')
    expect(response.headers.get('Access-Control-Allow-Methods')).toBe('GET, POST, PUT, DELETE, OPTIONS')
    expect(response.headers.get('Access-Control-Allow-Headers')).toBe('Content-Type, Authorization')
  })

  it('handles OPTIONS request for CORS', async () => {
    const { OPTIONS } = await import('../route')
    const response = await OPTIONS()
    
    expect(response.status).toBe(200)
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*')
    expect(response.headers.get('Access-Control-Allow-Methods')).toBe('GET, POST, PUT, DELETE, OPTIONS')
    expect(response.headers.get('Access-Control-Allow-Headers')).toBe('Content-Type, Authorization')
  })

  it('returns 500 error when spec generation fails', async () => {
    // Mock the spec generator to throw an error
    const { getOpenApiSpec } = await import('@/lib/openapi-spec')
    jest.mocked(getOpenApiSpec).mockImplementationOnce(() => {
      throw new Error('Generation failed')
    })

    const request = new NextRequest('http://localhost:3000/api/openapi', {
      method: 'GET'
    })
    const response = await GET(request)
    
    expect(response.status).toBe(500)
    
    const data = await response.json()
    expect(data).toHaveProperty('error', 'Failed to generate OpenAPI specification')
  })

  it('generates spec with correct server URLs', async () => {
    const request = new NextRequest('https://example.com/api/openapi', {
      method: 'GET'
    })
    const response = await GET(request)
    const data = await response.json()
    
    expect(data.servers).toBeInstanceOf(Array)
    expect(data.servers.length).toBeGreaterThan(0)
    expect(data.servers[0]).toHaveProperty('url')
    expect(data.servers[0]).toHaveProperty('description')
  })

  it('includes security schemes in specification', async () => {
    const request = new NextRequest('http://localhost:3000/api/openapi', {
      method: 'GET'
    })
    const response = await GET(request)
    const data = await response.json()
    
    expect(data.components.securitySchemes).toBeInstanceOf(Object)
    expect(data.components.securitySchemes).toHaveProperty('bearerAuth')
    
    const bearerAuth = data.components.securitySchemes.bearerAuth
    expect(bearerAuth.type).toBe('http')
    expect(bearerAuth.scheme).toBe('bearer')
    expect(bearerAuth.bearerFormat).toBe('JWT')
  })

  it('includes tags for endpoint organization', async () => {
    const request = new NextRequest('http://localhost:3000/api/openapi', {
      method: 'GET'
    })
    const response = await GET(request)
    const data = await response.json()
    
    expect(data.tags).toBeInstanceOf(Array)
    expect(data.tags.length).toBeGreaterThan(0)
    
    const firstTag = data.tags[0]
    expect(firstTag).toHaveProperty('name')
    expect(firstTag).toHaveProperty('description')
  })

  it('includes external documentation reference', async () => {
    const request = new NextRequest('http://localhost:3000/api/openapi', {
      method: 'GET'
    })
    const response = await GET(request)
    const data = await response.json()
    
    expect(data.externalDocs).toBeInstanceOf(Object)
    expect(data.externalDocs).toHaveProperty('description')
    expect(data.externalDocs).toHaveProperty('url')
  })
})