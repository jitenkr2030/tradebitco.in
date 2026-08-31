import { NextRequest } from 'next/server'
import { getOpenApiSpec } from './openapi-spec'

export interface ApiDocumentation {
  openapi: any
  postman: any
  markdown: string
  html: string
}

export class ApiDocumentationGenerator {
  static generateOpenApiSpec(request: NextRequest): any {
    return getOpenApiSpec(request)
  }

  static generatePostmanCollection(openapiSpec: any): any {
    const collection = {
      info: {
        name: openapiSpec.info.title,
        description: openapiSpec.info.description,
        version: openapiSpec.info.version,
        schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'
      },
      auth: {
        type: 'bearer',
        bearer: [
          {
            key: 'token',
            value: '{{access_token}}',
            type: 'string'
          }
        ]
      },
      variable: [
        {
          key: 'base_url',
          value: openapiSpec.servers[0].url,
          type: 'string'
        }
      ],
      item: [] as any[]
    }

    // Convert OpenAPI paths to Postman items
    Object.entries(openapiSpec.paths).forEach(([path, methods]: [string, any]) => {
      Object.entries(methods).forEach(([method, operation]: [string, any]) => {
        if (method === 'parameters') return

        const item = {
          name: operation.summary || operation.operationId || `${method.toUpperCase()} ${path}`,
          request: {
            method: method.toUpperCase(),
            header: [
              {
                key: 'Content-Type',
                value: 'application/json'
              }
            ] as Array<{ key: string; value: string; description?: any }>,
            url: {
              raw: '{{base_url}}' + path,
              host: ['{{base_url}}'],
              path: path.split('/').filter(Boolean),
              query: [] as Array<{ key: any; value: any; description?: any; disabled?: boolean }>
            },
            description: operation.description,
            body: {} as any
          }
        }

        // Add parameters
        if (operation.parameters) {
          operation.parameters.forEach((param: any) => {
            if (param.in === 'query') {
              if (!item.request.url.query) item.request.url.query = []
              item.request.url.query.push({
                key: param.name,
                value: param.example || '',
                description: param.description,
                disabled: !param.required
              })
            } else if (param.in === 'header') {
              item.request.header.push({
                key: param.name,
                value: param.example || '',
                description: param.description
              })
            }
          })
        }

        // Add request body
        if (operation.requestBody) {
          const contentType = Object.keys(operation.requestBody.content)[0]
          const schema = operation.requestBody.content[contentType].schema
          
          item.request.body = {
            mode: 'raw',
            raw: JSON.stringify(this.generateExampleFromSchema(schema), null, 2),
            options: {
              raw: {
                language: 'json'
              }
            }
          }
        }

        collection.item.push(item)
      })
    })

    return collection
  }

  static generateMarkdownDocumentation(openapiSpec: any): string {
    let markdown = `# ${openapiSpec.info.title}

${openapiSpec.info.description}

**Version:** ${openapiSpec.info.version}
**Base URL:** ${openapiSpec.servers[0].url}

## Table of Contents

- [Authentication](#authentication)
- [API Endpoints](#api-endpoints)
- [Error Handling](#error-handling)
- [Rate Limiting](#rate-limiting)

## Authentication

This API uses JWT Bearer authentication. Include the token in the Authorization header:

\`\`\`bash
Authorization: Bearer your-jwt-token
\`\`\`

## API Endpoints

`

    // Group endpoints by tags
    const endpointsByTag: Record<string, any[]> = {}
    
    Object.entries(openapiSpec.paths).forEach(([path, methods]: [string, any]) => {
      Object.entries(methods).forEach(([method, operation]: [string, any]) => {
        if (method === 'parameters') return

        const tag = operation.tags?.[0] || 'General'
        if (!endpointsByTag[tag]) {
          endpointsByTag[tag] = []
        }
        
        endpointsByTag[tag].push({
          method: method.toUpperCase(),
          path,
          operation
        })
      })
    })

    // Generate documentation for each tag
    Object.entries(endpointsByTag).forEach(([tag, endpoints]) => {
      markdown += `### ${tag}

`

      endpoints.forEach(({ method, path, operation }) => {
        markdown += `#### ${method} ${path}

${operation.description}

**Summary:** ${operation.summary}

`

        // Parameters
        if (operation.parameters && operation.parameters.length > 0) {
          markdown += `**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
`
          operation.parameters.forEach((param: any) => {
            markdown += `| ${param.name} | ${param.schema?.type || param.type} | ${param.required ? 'Yes' : 'No'} | ${param.description} |
`
          })
          markdown += `
`
        }

        // Request body
        if (operation.requestBody) {
          const contentType = Object.keys(operation.requestBody.content)[0]
          markdown += `**Request Body (${contentType}):**

\`\`\`json
${JSON.stringify(this.generateExampleFromSchema(operation.requestBody.content[contentType].schema), null, 2)}
\`\`\`

`
        }

        // Response
        if (operation.responses) {
          Object.entries(operation.responses).forEach(([status, response]: [string, any]) => {
            if (response.content && response.content['application/json']) {
              const schema = response.content['application/json'].schema
              markdown += `**Response (${status}):**

${response.description}

\`\`\`json
${JSON.stringify(this.generateExampleFromSchema(schema), null, 2)}
\`\`\`

`
            }
          })
        }

        markdown += `---\n\n`
      })
    })

    // Add error handling section
    markdown += `## Error Handling

The API uses standard HTTP status codes to indicate the success or failure of requests.

### Common Error Codes

| Status Code | Description |
|-------------|-------------|
| 200 | Success |
| 400 | Bad Request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not Found |
| 429 | Rate Limit Exceeded |
| 500 | Internal Server Error |

### Error Response Format

\`\`\`json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": {
      "field": "Additional error details"
    }
  }
}
\`\`\`

## Rate Limiting

The API implements rate limiting to ensure fair usage. Current limits:

- **Default:** 1000 requests per minute
- **Authentication:** 10 login attempts per minute
- **Market Data:** 200 requests per minute

Rate limit headers are included in each response:

\`\`\`bash
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 999
X-RateLimit-Reset: 1640995200
\`\`\`

`

    return markdown
  }

  static generateHtmlDocumentation(openapiSpec: any): string {
    const markdown = this.generateMarkdownDocumentation(openapiSpec)
    
    // Basic HTML wrapper
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${openapiSpec.info.title} - API Documentation</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 1200px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f8f9fa;
        }
        .container {
            background: white;
            padding: 40px;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        h1, h2, h3, h4 {
            color: #2c3e50;
            margin-top: 2rem;
        }
        h1 {
            border-bottom: 3px solid #3498db;
            padding-bottom: 10px;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
        }
        th, td {
            border: 1px solid #ddd;
            padding: 12px;
            text-align: left;
        }
        th {
            background-color: #f8f9fa;
            font-weight: 600;
        }
        pre {
            background-color: #f4f4f4;
            border: 1px solid #ddd;
            border-radius: 4px;
            padding: 16px;
            overflow-x: auto;
        }
        code {
            background-color: #f4f4f4;
            padding: 2px 4px;
            border-radius: 3px;
            font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
        }
        pre code {
            background: none;
            padding: 0;
        }
        .method {
            display: inline-block;
            padding: 4px 8px;
            border-radius: 3px;
            color: white;
            font-weight: bold;
            font-size: 0.9em;
        }
        .method-get { background-color: #28a745; }
        .method-post { background-color: #007bff; }
        .method-put { background-color: #ffc107; color: #212529; }
        .method-delete { background-color: #dc3545; }
        .method-patch { background-color: #6f42c1; }
        .endpoint {
            background-color: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            margin: 20px 0;
        }
        .toc {
            background-color: #e9ecef;
            padding: 20px;
            border-radius: 8px;
            margin-bottom: 30px;
        }
        .toc ul {
            list-style-type: none;
            padding-left: 0;
        }
        .toc li {
            margin: 5px 0;
        }
        .toc a {
            color: #007bff;
            text-decoration: none;
        }
        .toc a:hover {
            text-decoration: underline;
        }
    </style>
</head>
<body>
    <div class="container">
        ${this.convertMarkdownToHtml(markdown)}
    </div>
</body>
</html>`
  }

  private static convertMarkdownToHtml(markdown: string): string {
    return markdown
      .replace(/^# (.*$)/gim, '<h1>$1</h1>')
      .replace(/^## (.*$)/gim, '<h2>$1</h2>')
      .replace(/^### (.*$)/gim, '<h3>$1</h3>')
      .replace(/^#### (.*$)/gim, '<h4>$1</h4>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/^\* (.*$)/gim, '<li>$1</li>')
      .replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>')
      .replace(/```(json|bash)?\n([\s\S]*?)```/g, '<pre><code>$2</code></pre>')
      .replace(/`(.*?)`/g, '<code>$1</code>')
      .replace(/^(GET|POST|PUT|DELETE|PATCH) (.*)$/gm, (match, method, path) => {
        return `<div class="endpoint">
          <span class="method method-${method.toLowerCase()}">${method}</span>
          <code>${path}</code>
        </div>`
      })
      .replace(/^\|(.+)\|$/gm, (match, content) => {
        const cells = content.split('|').map(cell => cell.trim())
        return '<tr>' + cells.map(cell => `<td>${cell}</td>`).join('') + '</tr>'
      })
      .replace(/(<tr>.*<\/tr>)/s, '<table>$1</table>')
      .replace(/\n\n/g, '</p><p>')
      .replace(/^(?!<[h|t|p])/gm, '<p>')
      .replace(/<p>$/gm, '</p>')
  }

  private static generateExampleFromSchema(schema: any): any {
    if (!schema) return null

    if (schema.example) {
      return schema.example
    }

    if (schema.type === 'object') {
      const example: any = {}
      if (schema.properties) {
        Object.entries(schema.properties).forEach(([key, value]: [string, any]) => {
          example[key] = this.generateExampleFromSchema(value)
        })
      }
      return example
    }

    if (schema.type === 'array') {
      if (schema.items) {
        return [this.generateExampleFromSchema(schema.items)]
      }
      return []
    }

    if (schema.type === 'string') {
      if (schema.format === 'date-time') {
        return new Date().toISOString()
      }
      if (schema.format === 'email') {
        return 'user@example.com'
      }
      return schema.example || 'string'
    }

    if (schema.type === 'number' || schema.type === 'integer') {
      return schema.example || 0
    }

    if (schema.type === 'boolean') {
      return schema.example || true
    }

    return null
  }

  static generateAllDocumentation(request: NextRequest): ApiDocumentation {
    const openapiSpec = this.generateOpenApiSpec(request)
    const postmanCollection = this.generatePostmanCollection(openapiSpec)
    const markdown = this.generateMarkdownDocumentation(openapiSpec)
    const html = this.generateHtmlDocumentation(openapiSpec)

    return {
      openapi: openapiSpec,
      postman: postmanCollection,
      markdown,
      html
    }
  }
}