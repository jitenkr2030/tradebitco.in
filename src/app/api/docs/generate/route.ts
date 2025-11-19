import { NextRequest, NextResponse } from 'next/server'
import { ApiDocumentationGenerator } from '@/lib/api-docs-generator'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const format = searchParams.get('format') || 'json'

    const docs = ApiDocumentationGenerator.generateAllDocumentation(request)

    switch (format) {
      case 'openapi':
        return NextResponse.json(docs.openapi, {
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*'
          }
        })

      case 'postman':
        return NextResponse.json(docs.postman, {
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*'
          }
        })

      case 'markdown':
        return new NextResponse(docs.markdown, {
          headers: {
            'Content-Type': 'text/markdown',
            'Access-Control-Allow-Origin': '*'
          }
        })

      case 'html':
        return new NextResponse(docs.html, {
          headers: {
            'Content-Type': 'text/html',
            'Access-Control-Allow-Origin': '*'
          }
        })

      case 'json':
      default:
        return NextResponse.json({
          openapi: '/api/docs/generate?format=openapi',
          postman: '/api/docs/generate?format=postman',
          markdown: '/api/docs/generate?format=markdown',
          html: '/api/docs/generate?format=html'
        }, {
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*'
          }
        })
    }
  } catch (error) {
    console.error('Documentation generation error:', error)
    return NextResponse.json(
      { error: 'Failed to generate documentation' },
      { status: 500 }
    )
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    }
  })
}