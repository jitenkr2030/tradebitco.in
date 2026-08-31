import { NextRequest } from 'next/server'
import { createMocks } from 'node-mocks-http'
import { GET } from '../health/route'
import { db } from '@/lib/db'

// Mock the database
jest.mock('@/lib/db', () => ({
  db: {
    $queryRaw: jest.fn(),
  },
}))

describe('Health API', () => {
  let mockDb: any

  beforeEach(() => {
    mockDb = db
    jest.clearAllMocks()
  })

  it('returns healthy status when database is accessible', async () => {
    mockDb.$queryRaw.mockResolvedValue([{ '1': 1 }])
    
    const request = new NextRequest('http://localhost:3000/api/health', {
      method: 'GET'
    })
    const response = await GET(request)
    
    expect(response.status).toBe(200)
    const data = await response.json()
    expect(data).toEqual({
      status: 'healthy',
      timestamp: expect.any(String),
      uptime: expect.any(Number),
      database: 'connected',
    })
  })

  it('returns unhealthy status when database is not accessible', async () => {
    mockDb.$queryRaw.mockRejectedValue(new Error('Database connection failed'))
    
    const request = new NextRequest('http://localhost:3000/api/health', {
      method: 'GET'
    })
    const response = await GET(request)
    
    expect(response.status).toBe(503)
    const data = await response.json()
    expect(data).toEqual({
      status: 'unhealthy',
      timestamp: expect.any(String),
      uptime: expect.any(Number),
      database: 'disconnected',
      error: 'Database connection failed',
    })
  })

  it('handles database query errors gracefully', async () => {
    mockDb.$queryRaw.mockRejectedValue(new Error('Query timeout'))
    
    const request = new NextRequest('http://localhost:3000/api/health', {
      method: 'GET'
    })
    const response = await GET(request)
    
    expect(response.status).toBe(503)
    const data = await response.json()
    expect(data.status).toBe('unhealthy')
    expect(data.database).toBe('disconnected')
    expect(data.error).toBe('Query timeout')
  })

  it('includes proper timestamp in response', async () => {
    mockDb.$queryRaw.mockResolvedValue([{ '1': 1 }])
    
    const request = new NextRequest('http://localhost:3000/api/health', {
      method: 'GET'
    })
    const response = await GET(request)
    
    expect(response.status).toBe(200)
    const data = await response.json()
    
    expect(data.timestamp).toBeInstanceOf(String)
    const timestamp = new Date(data.timestamp)
    expect(timestamp).toBeInstanceOf(Date)
    expect(isNaN(timestamp.getTime())).toBe(false)
  })

  it('includes uptime in response', async () => {
    mockDb.$queryRaw.mockResolvedValue([{ '1': 1 }])
    
    const request = new NextRequest('http://localhost:3000/api/health', {
      method: 'GET'
    })
    const response = await GET(request)
    
    expect(response.status).toBe(200)
    const data = await response.json()
    
    expect(data.uptime).toBeInstanceOf(Number)
    expect(data.uptime).toBeGreaterThan(0)
  })

  it('handles unexpected database response format', async () => {
    mockDb.$queryRaw.mockResolvedValue([{}])
    
    const request = new NextRequest('http://localhost:3000/api/health', {
      method: 'GET'
    })
    const response = await GET(request)
    
    expect(response.status).toBe(200)
    const data = await response.json()
    expect(data.status).toBe('healthy')
  })

  it('handles empty database response', async () => {
    mockDb.$queryRaw.mockResolvedValue([])
    
    const request = new NextRequest('http://localhost:3000/api/health', {
      method: 'GET'
    })
    const response = await GET(request)
    
    expect(response.status).toBe(200)
    const data = await response.json()
    expect(data.status).toBe('healthy')
  })

  it('returns proper content type', async () => {
    mockDb.$queryRaw.mockResolvedValue([{ '1': 1 }])
    
    const request = new NextRequest('http://localhost:3000/api/health', {
      method: 'GET'
    })
    const response = await GET(request)
    
    expect(response.headers.get('content-type')).toContain('application/json')
  })

  it('handles concurrent requests', async () => {
    mockDb.$queryRaw.mockResolvedValue([{ '1': 1 }])
    
    const requests = [
      new NextRequest('http://localhost:3000/api/health'),
      new NextRequest('http://localhost:3000/api/health'),
      new NextRequest('http://localhost:3000/api/health'),
    ]
    
    const responses = await Promise.all(requests.map(req => GET(req)))
    
    responses.forEach(response => {
      expect(response.status).toBe(200)
    })
  })
})