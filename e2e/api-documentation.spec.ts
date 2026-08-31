import { test, expect } from '@playwright/test'

test.describe('API Documentation E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
  })

  test('homepage loads correctly', async ({ page }) => {
    await expect(page).toHaveTitle(/TradeBitcoin/)
    await expect(page.locator('h1')).toContainText('Trade Bitcoin with')
    await expect(page.locator('h1')).toContainText('Superhuman Intelligence')
  })

  test('API dropdown navigation works', async ({ page }) => {
    const apiLink = page.locator('a', { hasText: 'API' })
    await expect(apiLink).toBeVisible()
    
    // Hover over API link to show dropdown
    await apiLink.hover()
    
    // Wait for dropdown to appear
    const dropdown = page.locator('.absolute').filter({ hasText: 'API Overview' })
    await expect(dropdown).toBeVisible()
    
    // Check all dropdown items are present
    await expect(dropdown.locator('text=API Overview')).toBeVisible()
    await expect(dropdown.locator('text=Swagger UI')).toBeVisible()
    await expect(dropdown.locator('text=API Documentation')).toBeVisible()
    await expect(dropdown.locator('text=API Reference')).toBeVisible()
    await expect(dropdown.locator('text=OpenAPI Spec')).toBeVisible()
  })

  test('API dropdown links work correctly', async ({ page }) => {
    const apiLink = page.locator('a', { hasText: 'API' })
    await apiLink.hover()
    
    const dropdown = page.locator('.absolute').filter({ hasText: 'API Overview' })
    
    // Test API Overview link
    const apiOverviewLink = dropdown.locator('a', { hasText: 'API Overview' })
    await apiOverviewLink.click()
    await expect(page).toHaveURL('/api')
    
    // Go back to homepage
    await page.goto('/')
    await apiLink.hover()
    
    // Test Swagger UI link
    const swaggerUILink = dropdown.locator('a', { hasText: 'Swagger UI' })
    await swaggerUILink.click()
    await expect(page).toHaveURL('/swagger')
    await expect(page.locator('h1')).toContainText('Swagger UI')
  })

  test('Swagger UI page loads and functions', async ({ page }) => {
    await page.goto('/swagger')
    
    // Check page loads
    await expect(page.locator('h1')).toContainText('Swagger UI')
    await expect(page.locator('text=Interactive API documentation with live testing capabilities')).toBeVisible()
    
    // Check API stats section
    await expect(page.locator('text=API Stats')).toBeVisible()
    await expect(page.locator('text=15+')).toBeVisible() // Endpoints
    await expect(page.locator('text=JWT Bearer')).toBeVisible() // Authentication
    
    // Check interactive features section
    await expect(page.locator('text=Interactive Features')).toBeVisible()
    await expect(page.locator('text=Live Testing')).toBeVisible()
    await expect(page.locator('text=Authentication')).toBeVisible()
    
    // Check download button
    const downloadButton = page.locator('button', { hasText: 'Download Spec' })
    await expect(downloadButton).toBeVisible()
    
    // Check navigation links
    await expect(page.locator('a', { hasText: 'API Documentation' })).toBeVisible()
    await expect(page.locator('a', { hasText: 'API Reference' })).toBeVisible()
    await expect(page.locator('a', { hasText: 'API Dashboard' })).toBeVisible()
  })

  test('API Documentation page loads correctly', async ({ page }) => {
    await page.goto('/api-docs')
    
    // Check page loads
    await expect(page.locator('h1')).toContainText('API Documentation')
    await expect(page.locator('text=Build powerful trading applications with our comprehensive REST API and WebSocket streams')).toBeVisible()
    
    // Check getting started section
    await expect(page.locator('text=Getting Started')).toBeVisible()
    await expect(page.locator('text=Follow these simple steps to start using the TradeBitcoin API')).toBeVisible()
    
    // Check SDK examples
    await expect(page.locator('text=JavaScript/TypeScript')).toBeVisible()
    await expect(page.locator('text=Python')).toBeVisible()
    await expect(page.locator('text=Go')).toBeVisible()
    
    // Check endpoint sections
    await expect(page.locator('text=Authentication')).toBeVisible()
    await expect(page.locator('text=Trading')).toBeVisible()
    await expect(page.locator('text=Market Data')).toBeVisible()
  })

  test('OpenAPI JSON endpoint is accessible', async ({ page }) => {
    const response = await page.request.get('/api/openapi')
    expect(response.status()).toBe(200)
    
    const data = await response.json()
    expect(data).toHaveProperty('openapi')
    expect(data).toHaveProperty('info')
    expect(data.info).toHaveProperty('title', 'TradeBitcoin API')
    expect(data.info).toHaveProperty('version')
  })

  test('Documentation generator endpoint works', async ({ page }) => {
    // Test available formats
    const response = await page.request.get('/api/docs/generate')
    expect(response.status()).toBe(200)
    
    const data = await response.json()
    expect(data).toHaveProperty('openapi')
    expect(data).toHaveProperty('postman')
    expect(data).toHaveProperty('markdown')
    expect(data).toHaveProperty('html')
    
    // Test OpenAPI format
    const openapiResponse = await page.request.get('/api/docs/generate?format=openapi')
    expect(openapiResponse.status()).toBe(200)
    
    const openapiData = await openapiResponse.json()
    expect(openapiData).toHaveProperty('openapi')
    
    // Test Markdown format
    const markdownResponse = await page.request.get('/api/docs/generate?format=markdown')
    expect(markdownResponse.status()).toBe(200)
    
    const markdownText = await markdownResponse.text()
    expect(markdownText).toContain('# TradeBitcoin API')
  })

  test('API root endpoint provides correct information', async ({ page }) => {
    const response = await page.request.get('/api')
    expect(response.status()).toBe(200)
    
    const data = await response.json()
    expect(data).toHaveProperty('message', 'Welcome to the Trading Platform API')
    expect(data).toHaveProperty('version')
    expect(data).toHaveProperty('documentation')
    expect(data.documentation).toHaveProperty('swagger', '/api-docs')
    expect(data.documentation).toHaveProperty('openapi', '/api/openapi')
    expect(data.documentation).toHaveProperty('swagger_ui', '/swagger')
    expect(data.documentation).toHaveProperty('docs_generator', '/api/docs/generate')
  })

  test('responsive design works on mobile', async ({ page }) => {
    // Set viewport to mobile size
    await page.setViewportSize({ width: 375, height: 667 })
    
    await page.goto('/')
    
    // Check main elements are visible on mobile
    await expect(page.locator('h1')).toBeVisible()
    await expect(page.locator('text=Start Trading Free')).toBeVisible()
    
    // API dropdown might be hidden on mobile, check if API link exists
    const apiLink = page.locator('a', { hasText: 'API' })
    const isVisible = await apiLink.isVisible()
    
    // If not visible in main nav, check mobile menu
    if (!isVisible) {
      // Look for mobile menu button
      const mobileMenuButton = page.locator('button[aria-label="Toggle menu"]')
      if (await mobileMenuButton.isVisible()) {
        await mobileMenuButton.click()
        await expect(page.locator('a', { hasText: 'API' })).toBeVisible()
      }
    }
  })

  test('navigation between documentation pages works', async ({ page }) => {
    // Start at homepage
    await page.goto('/')
    
    // Navigate to Swagger UI
    await page.click('a', { hasText: 'API' })
    await page.click('a', { hasText: 'Swagger UI' })
    await expect(page).toHaveURL('/swagger')
    await expect(page.locator('h1')).toContainText('Swagger UI')
    
    // Navigate to API Documentation
    await page.click('a', { hasText: 'API Documentation' })
    await expect(page).toHaveURL('/api-docs')
    await expect(page.locator('h1')).toContainText('API Documentation')
    
    // Navigate back to homepage
    await page.click('a', { hasText: 'TradeBitcoin' })
    await expect(page).toHaveURL('/')
  })

  test('error handling works correctly', async ({ page }) => {
    // Test 404 page
    await page.goto('/non-existent-page')
    await expect(page.locator('h1')).toContainText('404') || expect(page.locator('text=Page Not Found')).toBeVisible()
    
    // Test API error handling
    const response = await page.request.get('/api/non-existent-endpoint')
    expect(response.status()).toBe(404)
  })

  test('accessibility features work', async ({ page }) => {
    await page.goto('/swagger')
    
    // Check for proper heading structure
    const headings = await page.locator('h1, h2, h3, h4, h5, h6').all()
    expect(headings.length).toBeGreaterThan(0)
    
    // Check for alt text on images
    const images = await page.locator('img').all()
    for (const image of images) {
      const altText = await image.getAttribute('alt')
      expect(altText).not.toBeNull()
    }
    
    // Check keyboard navigation
    await page.keyboard.press('Tab')
    const focusedElement = await page.locator(':focus')
    expect(await focusedElement.count()).toBeGreaterThan(0)
  })

  test('performance and loading times', async ({ page }) => {
    // Test homepage load time
    const startTime = Date.now()
    await page.goto('/')
    const loadTime = Date.now() - startTime
    expect(loadTime).toBeLessThan(5000) // Should load in under 5 seconds
    
    // Test Swagger UI page load time
    const swaggerStartTime = Date.now()
    await page.goto('/swagger')
    const swaggerLoadTime = Date.now() - swaggerStartTime
    expect(swaggerLoadTime).toBeLessThan(5000)
    
    // Test API response time
    const apiStartTime = Date.now()
    const response = await page.request.get('/api/openapi')
    const apiResponseTime = Date.now() - apiStartTime
    expect(apiResponseTime).toBeLessThan(1000) // API should respond in under 1 second
    expect(response.status()).toBe(200)
  })
})