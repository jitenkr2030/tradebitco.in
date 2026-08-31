import { db } from '@/lib/db'

// Database optimization service
export class DatabaseOptimizationService {
  /**
   * Analyze query performance and suggest optimizations
   */
  async analyzeQueryPerformance(): Promise<{
    slowQueries: Array<{
      query: string
      executionTime: number
      calls: number
      suggestions: string[]
    }>
    recommendations: string[]
    indexUsage: Record<string, {
      tableName: string
      indexName: string
      usage: number
      size: string
    }>
  }> {
    try {
      // Get slow queries (SQLite specific)
      const slowQueriesResult = await db.$queryRaw`
        SELECT 
          sql,
          avg_time_ms as avgTime,
          count(*) as calls
        FROM sqlite_master 
        WHERE type = 'table' 
        AND name NOT LIKE 'sqlite_%'
        AND sql IS NOT NULL
        GROUP BY sql
        HAVING avg_time_ms > 100
        ORDER BY avg_time_ms DESC
        LIMIT 10
      ` as any[]

      const slowQueries = slowQueriesResult.map((row: any) => ({
        query: row.sql,
        executionTime: row.avgTime,
        calls: row.calls,
        suggestions: this.generateQuerySuggestions(row.sql),
      }))

      // Get index usage statistics
      const indexStats = await this.getIndexUsageStats()

      // Generate recommendations
      const recommendations = this.generateOptimizationRecommendations(slowQueries, indexStats)

      return {
        slowQueries,
        recommendations,
        indexUsage: indexStats,
      }
    } catch (error) {
      console.error('Error analyzing query performance:', error)
      return {
        slowQueries: [],
        recommendations: ['Unable to analyze query performance'],
        indexUsage: {},
      }
    }
  }

  /**
   * Get index usage statistics
   */
  private async getIndexUsageStats(): Promise<Record<string, any>> {
    try {
      const result = await db.$queryRaw`
        SELECT 
          m.tbl_name as tableName,
          i.name as indexName,
          s.stat as usage
        FROM sqlite_master m
        LEFT JOIN sqlite_master i ON m.name = i.tbl_name AND i.type = 'index'
        LEFT JOIN sqlite_stat1 s ON s.tbl = m.name AND s.idx = i.name
        WHERE m.type = 'table'
        AND m.name NOT LIKE 'sqlite_%'
        ORDER BY m.tbl_name, i.name
      ` as any[]

      const indexStats: Record<string, any> = {}
      
      result.forEach((row: any) => {
        if (row.indexName) {
          indexStats[`${row.tableName}.${row.indexName}`] = {
            tableName: row.tableName,
            indexName: row.indexName,
            usage: parseInt(row.usage) || 0,
            size: 'Unknown', // SQLite doesn't provide index size easily
          }
        }
      })

      return indexStats
    } catch (error) {
      console.error('Error getting index stats:', error)
      return {}
    }
  }

  /**
   * Generate query optimization suggestions
   */
  private generateQuerySuggestions(query: string): string[] {
    const suggestions: string[] = []

    // Check for missing WHERE clauses
    if (query.toLowerCase().includes('select * from') && !query.toLowerCase().includes('where')) {
      suggestions.push('Consider adding a WHERE clause to limit results')
    }

    // Check for missing LIMIT clauses
    if (query.toLowerCase().includes('select * from') && !query.toLowerCase().includes('limit')) {
      suggestions.push('Consider adding a LIMIT clause to prevent large result sets')
    }

    // Check for JOIN without proper indexing
    if (query.toLowerCase().includes('join')) {
      suggestions.push('Ensure JOIN columns are properly indexed')
    }

    // Check for ORDER BY without index
    if (query.toLowerCase().includes('order by')) {
      suggestions.push('Consider adding an index on ORDER BY columns')
    }

    // Check for subqueries that could be optimized
    if (query.toLowerCase().includes('select (select')) {
      suggestions.push('Consider rewriting subqueries as JOINs for better performance')
    }

    return suggestions
  }

  /**
   * Generate optimization recommendations
   */
  private generateOptimizationRecommendations(
    slowQueries: any[],
    indexStats: Record<string, any>
  ): string[] {
    const recommendations: string[] = []

    // Analyze slow queries
    if (slowQueries.length > 0) {
      recommendations.push(`${slowQueries.length} slow queries detected. Consider optimizing them.`)
    }

    // Check for unused indexes
    const unusedIndexes = Object.values(indexStats).filter((stat: any) => stat.usage === 0)
    if (unusedIndexes.length > 0) {
      recommendations.push(`${unusedIndexes.length} unused indexes detected. Consider removing them.`)
    }

    // General recommendations
    recommendations.push('Regularly run ANALYZE to update query planner statistics')
    recommendations.push('Consider using connection pooling for better performance')
    recommendations.push('Monitor database size and consider archiving old data')
    recommendations.push('Use prepared statements for frequently executed queries')

    return recommendations
  }

  /**
   * Optimize database tables
   */
  async optimizeTables(): Promise<{
    success: boolean
    message: string
    optimizedTables: string[]
    errors: string[]
  }> {
    const optimizedTables: string[] = []
    const errors: string[] = []

    try {
      // Get all user tables
      const tablesResult = await db.$queryRaw`
        SELECT name FROM sqlite_master 
        WHERE type = 'table' 
        AND name NOT LIKE 'sqlite_%'
      ` as any[]

      const tables = tablesResult.map((row: any) => row.name)

      for (const table of tables) {
        try {
          // Run VACUUM to optimize the table
          await db.$executeRawUnsafe(`VACUUM ${table}`)
          
          // Run ANALYZE to update statistics
          await db.$executeRawUnsafe(`ANALYZE ${table}`)
          
          optimizedTables.push(table)
        } catch (error) {
          console.error(`Error optimizing table ${table}:`, error)
          errors.push(`Failed to optimize table ${table}: ${error}`)
        }
      }

      return {
        success: errors.length === 0,
        message: `Optimized ${optimizedTables.length} tables`,
        optimizedTables,
        errors,
      }
    } catch (error) {
      console.error('Error optimizing tables:', error)
      return {
        success: false,
        message: 'Failed to optimize tables',
        optimizedTables: [],
        errors: [error instanceof Error ? error.message : 'Unknown error'],
      }
    }
  }

  /**
   * Create missing indexes based on query patterns
   */
  async createOptimizedIndexes(): Promise<{
    success: boolean
    message: string
    createdIndexes: Array<{
      tableName: string
      indexName: string
      columns: string[]
    }>
    errors: string[]
  }> {
    const createdIndexes: Array<{
      tableName: string
      indexName: string
      columns: string[]
    }> = []
    const errors: string[] = []

    try {
      // Define recommended indexes based on common query patterns
      const recommendedIndexes = [
        { table: 'orders', columns: ['userId', 'status', 'createdAt'] },
        { table: 'trades', columns: ['userId', 'createdAt', 'side'] },
        { table: 'portfolios', columns: ['userId', 'status', 'type'] },
        { table: 'portfolio_performance', columns: ['portfolioId', 'date'] },
        { table: 'markets', columns: ['exchangeId', 'status', 'symbol'] },
        { table: 'assets', columns: ['symbol', 'type', 'category'] },
      ]

      for (const index of recommendedIndexes) {
        try {
          const indexName = `idx_${index.table}_${index.columns.join('_')}`
          
          // Check if index already exists
          const existingIndex = await db.$queryRawUnsafe(`
            SELECT name FROM sqlite_master 
            WHERE type = 'index' 
            AND tbl_name = ? 
            AND name = ?
          `, index.table, indexName) as any[]

          if (existingIndex.length === 0) {
            // Create the index
            await db.$executeRawUnsafe(`
              CREATE INDEX ${indexName} ON ${index.table} (${index.columns.join(', ')})
            `)
            
            createdIndexes.push({
              tableName: index.table,
              indexName,
              columns: index.columns,
            })
          }
        } catch (error) {
          console.error(`Error creating index for ${index.table}:`, error)
          errors.push(`Failed to create index for ${index.table}: ${error}`)
        }
      }

      return {
        success: errors.length === 0,
        message: `Created ${createdIndexes.length} optimized indexes`,
        createdIndexes,
        errors,
      }
    } catch (error) {
      console.error('Error creating optimized indexes:', error)
      return {
        success: false,
        message: 'Failed to create optimized indexes',
        createdIndexes: [],
        errors: [error instanceof Error ? error.message : 'Unknown error'],
      }
    }
  }

  /**
   * Get database statistics
   */
  async getDatabaseStats(): Promise<{
    databaseSize: string
    tableCount: number
    indexCount: number
    totalRows: Record<string, number>
    lastOptimized?: string
  }> {
    try {
      // Get database size (SQLite specific)
      const dbSizeResult = await db.$queryRaw`
        SELECT page_count * page_size as size FROM pragma_page_count(), pragma_page_size()
      ` as any[]
      const databaseSize = this.formatBytes(dbSizeResult[0]?.size || 0)

      // Get table count
      const tableCountResult = await db.$queryRaw`
        SELECT COUNT(*) as count FROM sqlite_master 
        WHERE type = 'table' 
        AND name NOT LIKE 'sqlite_%'
      ` as any[]
      const tableCount = tableCountResult[0]?.count || 0

      // Get index count
      const indexCountResult = await db.$queryRaw`
        SELECT COUNT(*) as count FROM sqlite_master 
        WHERE type = 'index'
      ` as any[]
      const indexCount = indexCountResult[0]?.count || 0

      // Get row counts for each table
      const tablesResult = await db.$queryRaw`
        SELECT name FROM sqlite_master 
        WHERE type = 'table' 
        AND name NOT LIKE 'sqlite_%'
      ` as any[]
      
      const totalRows: Record<string, number> = {}
      
      for (const table of tablesResult) {
        try {
          const rowResult = await db.$queryRawUnsafe(`
            SELECT COUNT(*) as count FROM ${table.name}
          `) as any[]
          totalRows[table.name] = rowResult[0]?.count || 0
        } catch (error) {
          console.error(`Error getting row count for ${table.name}:`, error)
          totalRows[table.name] = 0
        }
      }

      return {
        databaseSize,
        tableCount,
        indexCount,
        totalRows,
      }
    } catch (error) {
      console.error('Error getting database stats:', error)
      return {
        databaseSize: 'Unknown',
        tableCount: 0,
        indexCount: 0,
        totalRows: {},
      }
    }
  }

  /**
   * Format bytes to human readable format
   */
  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 Bytes'
    
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  /**
   * Clean up old data
   */
  async cleanupOldData(daysToKeep: number = 90): Promise<{
    success: boolean
    message: string
    deletedRows: number
    tablesCleaned: string[]
    errors: string[]
  }> {
    const tablesCleaned: string[] = []
    const errors: string[] = []
    let totalDeletedRows = 0

    try {
      const cutoffDate = new Date()
      cutoffDate.setDate(cutoffDate.getDate() - daysToKeep)

      // Tables to clean up with date columns
      const tablesToClean = [
        { table: 'orders', dateColumn: 'createdAt' },
        { table: 'trades', dateColumn: 'createdAt' },
        { table: 'portfolio_performance', dateColumn: 'date' },
        { table: 'audit_logs', dateColumn: 'createdAt' },
        { table: 'api_usage', dateColumn: 'createdAt' },
      ]

      for (const { table, dateColumn } of tablesToClean) {
        try {
          const result = await db.$executeRawUnsafe(`
            DELETE FROM ${table} 
            WHERE ${dateColumn} < ?
          `, cutoffDate)

          const deletedRows = Array.isArray(result) ? 0 : (result as any).changes || 0
          totalDeletedRows += deletedRows

          if (deletedRows > 0) {
            tablesCleaned.push(table)
          }
        } catch (error) {
          console.error(`Error cleaning up ${table}:`, error)
          errors.push(`Failed to clean up ${table}: ${error}`)
        }
      }

      return {
        success: errors.length === 0,
        message: `Cleaned up ${totalDeletedRows} old rows from ${tablesCleaned.length} tables`,
        deletedRows: totalDeletedRows,
        tablesCleaned,
        errors,
      }
    } catch (error) {
      console.error('Error cleaning up old data:', error)
      return {
        success: false,
        message: 'Failed to clean up old data',
        deletedRows: 0,
        tablesCleaned: [],
        errors: [error instanceof Error ? error.message : 'Unknown error'],
      }
    }
  }
}

// Export singleton instance
export const databaseOptimizationService = new DatabaseOptimizationService()