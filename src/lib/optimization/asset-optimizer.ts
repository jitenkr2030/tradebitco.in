import { NextResponse } from 'next/server'
import { logger } from '../logging/production-logger'

export interface AssetOptimizationConfig {
  images: {
    formats: ('webp' | 'avif' | 'jpeg' | 'png')[]
    quality: number
    sizes: number[]
    lazyLoad: boolean
    placeholder: 'blur' | 'empty'
  }
  fonts: {
    optimize: boolean
    preload: boolean
    display: 'swap' | 'block' | 'fallback' | 'optional'
  }
  scripts: {
    minify: boolean
    bundle: boolean
    defer: boolean
    async: boolean
  }
  styles: {
    minify: boolean
    purge: boolean
    critical: boolean
  }
}

export const defaultAssetConfig: AssetOptimizationConfig = {
  images: {
    formats: ['webp', 'avif'],
    quality: 85,
    sizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    lazyLoad: true,
    placeholder: 'blur'
  },
  fonts: {
    optimize: true,
    preload: true,
    display: 'swap'
  },
  scripts: {
    minify: true,
    bundle: true,
    defer: true,
    async: false
  },
  styles: {
    minify: true,
    purge: true,
    critical: true
  }
}

// Image optimization utilities
export class ImageOptimizer {
  static generateSrcSet(
    baseUrl: string,
    widths: number[],
    format?: string
  ): string {
    return widths
      .map(width => {
        const url = new URL(baseUrl, process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000')
        url.searchParams.set('w', width.toString())
        if (format) {
          url.searchParams.set('format', format)
        }
        return `${url.toString()} ${width}w`
      })
      .join(', ')
  }

  static generateSizes(
    breakpoints: { min: number; max: number; size: string }[]
  ): string {
    return breakpoints
      .map(bp => `(min-width: ${bp.min}px) ${bp.size}`)
      .join(', ')
  }

  static getOptimizedImageUrl(
    src: string,
    width?: number,
    quality?: number,
    format?: string
  ): string {
    const url = new URL(src, process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000')
    
    if (width) {
      url.searchParams.set('w', width.toString())
    }
    
    if (quality) {
      url.searchParams.set('q', quality.toString())
    }
    
    if (format) {
      url.searchParams.set('format', format)
    }
    
    return url.toString()
  }

  static generateBlurPlaceholder(
    src: string,
    width: number = 20,
    height: number = 20
  ): string {
    // This would generate a base64 encoded blur placeholder
    // For now, return a simple data URL
    return 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHZpZXdCb3g9IjAgMCAyMCAyMCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjIwIiBoZWlnaHQ9IjIwIiBmaWxsPSIjRjNGNEY2Ii8+Cjwvc3ZnPgo='
  }
}

// Font optimization utilities
export class FontOptimizer {
  static generateFontFace(
    fontFamily: string,
    src: string,
    weight: string = '400',
    style: string = 'normal',
    display: string = 'swap'
  ): string {
    return `
      @font-face {
        font-family: '${fontFamily}';
        src: url('${src}') format('woff2');
        font-weight: ${weight};
        font-style: ${style};
        font-display: ${display};
      }
    `.trim()
  }

  static generatePreloadLink(
    href: string,
    as: 'font' | 'style' | 'script' = 'font',
    crossorigin: string = 'anonymous'
  ): string {
    return `<link rel="preload" href="${href}" as="${as}" crossorigin="${crossorigin}">`
  }

  static getOptimizedFontUrl(
    originalUrl: string,
    format: 'woff2' | 'woff' | 'ttf' = 'woff2'
  ): string {
    const url = new URL(originalUrl)
    const ext = url.pathname.split('.').pop()
    url.pathname = url.pathname.replace(`.${ext}`, `.${format}`)
    return url.toString()
  }
}

// Script optimization utilities
export class ScriptOptimizer {
  static generateScriptTag(
    src: string,
    options: {
      defer?: boolean
      async?: boolean
      module?: boolean
      crossorigin?: string
      integrity?: string
    } = {}
  ): string {
    const attributes = []
    
    if (options.defer) attributes.push('defer')
    if (options.async) attributes.push('async')
    if (options.module) attributes.push('type="module"')
    if (options.crossorigin) attributes.push(`crossorigin="${options.crossorigin}"`)
    if (options.integrity) attributes.push(`integrity="${options.integrity}"`)
    
    return `<script src="${src}" ${attributes.join(' ')}></script>`
  }

  static generatePreloadLink(
    href: string,
    as: 'script' = 'script',
    crossorigin: string = 'anonymous'
  ): string {
    return `<link rel="preload" href="${href}" as="${as}" crossorigin="${crossorigin}">`
  }
}

// Style optimization utilities
export class StyleOptimizer {
  static generateCriticalCss(criticalCss: string): string {
    return `
      <style data-critical>
        ${criticalCss}
      </style>
    `.trim()
  }

  static generatePreloadLink(
    href: string,
    as: 'style' = 'style'
  ): string {
    return `<link rel="preload" href="${href}" as="${as}">`
  }

  static generateStyleTag(
    href: string,
    options: {
      media?: string
      integrity?: string
      crossorigin?: string
    } = {}
  ): string {
    const attributes = []
    
    if (options.media) attributes.push(`media="${options.media}"`)
    if (options.integrity) attributes.push(`integrity="${options.integrity}"`)
    if (options.crossorigin) attributes.push(`crossorigin="${options.crossorigin}"`)
    
    return `<link rel="stylesheet" href="${href}" ${attributes.join(' ')}>`
  }
}

// Asset optimization middleware
export async function optimizeAssets(response: NextResponse): Promise<NextResponse> {
  const headers = response.headers
  
  // Add cache headers for static assets
  if (response.headers.get('content-type')?.includes('image/')) {
    headers.set('Cache-Control', 'public, max-age=31536000, immutable')
    headers.set('Vary', 'Accept')
  }
  
  // Add compression headers
  headers.set('Accept-Encoding', 'gzip, deflate, br')
  
  // Add security headers
  headers.set('X-Content-Type-Options', 'nosniff')
  headers.set('X-Frame-Options', 'DENY')
  headers.set('X-XSS-Protection', '1; mode=block')
  
  return response
}

// Asset optimization utilities
export class AssetOptimizer {
  private config: AssetOptimizationConfig

  constructor(config: AssetOptimizationConfig = defaultAssetConfig) {
    this.config = config
  }

  async optimizeImage(imageData: Buffer, options: {
    width?: number
    height?: number
    quality?: number
    format?: 'webp' | 'avif' | 'jpeg' | 'png'
  } = {}): Promise<Buffer> {
    // This would integrate with image optimization libraries like sharp
    // For now, return the original data
    return imageData
  }

  async optimizeScript(scriptContent: string): Promise<string> {
    // This would integrate with JavaScript minifiers
    // For now, return the original content
    return scriptContent
  }

  async optimizeStyle(styleContent: string): Promise<string> {
    // This would integrate with CSS minifiers and purgers
    // For now, return the original content
    return styleContent
  }

  generateImageProps(src: string, alt: string, options: {
    width?: number
    height?: number
    priority?: boolean
    loading?: 'lazy' | 'eager'
    placeholder?: 'blur' | 'empty'
  } = {}) {
    const {
      width,
      height,
      priority = false,
      loading = this.config.images.lazyLoad ? 'lazy' : 'eager',
      placeholder = this.config.images.placeholder
    } = options

    const srcSet = ImageOptimizer.generateSrcSet(
      src,
      this.config.images.sizes,
      this.config.images.formats[0]
    )

    const sizes = ImageOptimizer.generateSizes([
      { min: 0, max: 640, size: '100vw' },
      { min: 641, max: 1024, size: '50vw' },
      { min: 1025, max: Infinity, size: '33vw' }
    ])

    return {
      src,
      alt,
      width,
      height,
      srcSet,
      sizes,
      priority,
      loading,
      placeholder: placeholder === 'blur' ? ImageOptimizer.generateBlurPlaceholder(src) : undefined
    }
  }
}

// Performance monitoring for assets
export class AssetPerformanceMonitor {
  private static metrics: Map<string, number> = new Map()

  static trackAssetLoad(assetUrl: string, loadTime: number): void {
    this.metrics.set(assetUrl, loadTime)
    
    // Log slow loading assets
    if (loadTime > 3000) { // 3 seconds
      logger.warn('Slow loading asset detected', {
        assetUrl,
        loadTime,
        timestamp: new Date().toISOString()
      })
    }
  }

  static getMetrics(): Record<string, number> {
    return Object.fromEntries(this.metrics)
  }

  static getAverageLoadTime(): number {
    const values = Array.from(this.metrics.values())
    return values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 0
  }

  static getSlowAssets(threshold: number = 3000): string[] {
    return Array.from(this.metrics.entries())
      .filter(([_, loadTime]) => loadTime > threshold)
      .map(([assetUrl, _]) => assetUrl)
  }
}

// Export default instance
export const assetOptimizer = new AssetOptimizer()