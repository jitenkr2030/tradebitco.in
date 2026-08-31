'use client'

import { useEffect, useState } from 'react'
import { SwaggerUIBundle } from 'swagger-ui-dist'
import 'swagger-ui-dist/swagger-ui.css'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  BookOpen, 
  ExternalLink, 
  Github, 
  Download, 
  Shield, 
  Zap,
  Database,
  Users,
  BarChart3,
  Key,
  CheckCircle,
  AlertCircle
} from 'lucide-react'

export default function SwaggerPage() {
  const [isLoading, setIsLoading] = useState(true)
  const [apiSpec, setApiSpec] = useState<any>(null)

  useEffect(() => {
    const loadSwagger = async () => {
      try {
        // Fetch the OpenAPI specification
        const response = await fetch('/api/openapi')
        const spec = await response.json()
        setApiSpec(spec)
        
        // Initialize Swagger UI
        if (typeof window !== 'undefined') {
          SwaggerUIBundle({
            url: '/api/openapi',
            dom_id: '#swagger-ui',
            deepLinking: true,
            presets: [
              SwaggerUIBundle.presets.apis,
              SwaggerUIBundle.SwaggerUIStandalonePreset
            ],
            layout: 'StandaloneLayout',
            defaultModelsExpandDepth: -1,
            defaultModelExpandDepth: 1,
            displayRequestDuration: true,
            docExpansion: 'list',
            filter: true,
            showExtensions: true,
            showCommonExtensions: true,
            supportedSubmitMethods: ['get', 'post', 'put', 'delete', 'patch'],
            validatorUrl: null,
            persistAuthorization: true,
            onComplete: () => {
              setIsLoading(false)
            }
          })
        }
      } catch (error) {
        console.error('Failed to load Swagger UI:', error)
        setIsLoading(false)
      }
    }

    loadSwagger()
  }, [])

  const downloadSpec = () => {
    if (apiSpec) {
      const dataStr = JSON.stringify(apiSpec, null, 2)
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr)
      
      const exportFileDefaultName = 'tradebitcoin-api-spec.json'
      
      const linkElement = document.createElement('a')
      linkElement.setAttribute('href', dataUri)
      linkElement.setAttribute('download', exportFileDefaultName)
      linkElement.click()
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-orange-600 to-orange-700 text-white py-20">
        <div className="container mx-auto px-4">
          <div className="flex flex-col lg:flex-row items-center justify-between">
            <div className="lg:w-2/3 mb-8 lg:mb-0">
              <h1 className="text-4xl md:text-6xl font-bold mb-6">Swagger UI</h1>
              <p className="text-xl md:text-2xl mb-8">
                Interactive API documentation with live testing capabilities
              </p>
              <div className="flex flex-wrap gap-4">
                <Button size="lg" variant="secondary" className="bg-white text-orange-600 hover:bg-gray-100" onClick={downloadSpec}>
                  <Download className="w-5 h-5 mr-2" />
                  Download Spec
                </Button>
                <Button size="lg" variant="outline" className="border-white text-white hover:bg-white hover:text-orange-600">
                  <Github className="w-5 h-5 mr-2" />
                  View on GitHub
                </Button>
                <Button size="lg" variant="outline" className="border-white text-white hover:bg-white hover:text-orange-600" onClick={() => window.open('/api/openapi', '_blank')}>
                  <ExternalLink className="w-5 h-5 mr-2" />
                  Raw JSON
                </Button>
              </div>
            </div>
            <div className="lg:w-1/3">
              <Card className="bg-white/10 backdrop-blur-sm border-white/20">
                <CardHeader>
                  <CardTitle className="text-white">API Stats</CardTitle>
                </CardHeader>
                <CardContent className="text-white">
                  <div className="space-y-4">
                    <div className="flex justify-between">
                      <span>Endpoints</span>
                      <Badge variant="secondary">15+</Badge>
                    </div>
                    <div className="flex justify-between">
                      <span>Authentication</span>
                      <Badge variant="secondary">JWT Bearer</Badge>
                    </div>
                    <div className="flex justify-between">
                      <span>Response Formats</span>
                      <Badge variant="secondary">JSON</Badge>
                    </div>
                    <div className="flex justify-between">
                      <span>Rate Limit</span>
                      <Badge variant="secondary">1000/min</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Interactive Features</h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Test API endpoints directly from your browser with our interactive Swagger UI
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardHeader>
                <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mb-4">
                  <Zap className="w-6 h-6 text-orange-600" />
                </div>
                <CardTitle>Live Testing</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  Test API endpoints with real-time responses and parameter validation
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mb-4">
                  <Key className="w-6 h-6 text-orange-600" />
                </div>
                <CardTitle>Authentication</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  Built-in JWT authentication with persistent authorization
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mb-4">
                  <BarChart3 className="w-6 h-6 text-orange-600" />
                </div>
                <CardTitle>Response Time</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  Monitor API response times and performance metrics
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mb-4">
                  <Download className="w-6 h-6 text-orange-600" />
                </div>
                <CardTitle>Export</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  Download OpenAPI specification in JSON format
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Loading State */}
      {isLoading && (
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading Swagger UI...</p>
            </div>
          </div>
        </div>
      )}

      {/* Swagger UI Container */}
      <div className="container mx-auto px-4 pb-16">
        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          <div className="p-4 bg-gray-50 border-b">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">API Documentation</h2>
              <div className="flex gap-2">
                <Badge variant="outline">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Live
                </Badge>
                <Badge variant="outline">
                  <Shield className="w-3 h-3 mr-1" />
                  Secured
                </Badge>
              </div>
            </div>
          </div>
          <div id="swagger-ui" className="min-h-screen"></div>
        </div>
      </div>

      {/* Quick Links */}
      <section className="py-16 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Quick Links</h2>
            <p className="text-lg text-gray-600">
              Access additional API resources and documentation
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5" />
                  API Documentation
                </CardTitle>
                <CardDescription>
                  Comprehensive API documentation with examples
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="outline" className="w-full" onClick={() => window.open('/api-docs', '_blank')}>
                  View Documentation
                </Button>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ExternalLink className="w-5 h-5" />
                  API Reference
                </CardTitle>
                <CardDescription>
                  Detailed API reference with all endpoints
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="outline" className="w-full" onClick={() => window.open('/api-reference', '_blank')}>
                  View Reference
                </Button>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Database className="w-5 h-5" />
                  API Dashboard
                </CardTitle>
                <CardDescription>
                  Monitor API usage and performance
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="outline" className="w-full" onClick={() => window.open('/api-dashboard', '_blank')}>
                  View Dashboard
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </div>
  )
}