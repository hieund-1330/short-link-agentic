import { clickLog, redirectStats } from '@/drizzle/schema'
import { db } from '@/lib/db'
import { logger } from '@/lib/logger'
import { eq, sql } from 'drizzle-orm'

export interface ClickEventData {
  shortCode: string
  originalUrl: string
  ipAddress: string
  userAgent: string
  referer: string | null
  redirectTime: number
  country?: string
  city?: string
  deviceType?: string
  browser?: string
  os?: string
}

export class AnalyticsLogger {
  /**
   * Log a click event asynchronously
   */
  static async logClick(event: ClickEventData): Promise<void> {
    try {
      // Insert click log
      await db.insert(clickLog).values({
        shortCode: event.shortCode,
        originalUrl: event.originalUrl,
        ipAddress: this.hashIp(event.ipAddress),
        userAgent: event.userAgent,
        referer: event.referer,
        country: event.country,
        city: event.city,
        deviceType: event.deviceType,
        browser: event.browser,
        os: event.os,
        redirectTime: event.redirectTime,
      })
      
      // Update stats asynchronously
      this.updateStats(event.shortCode).catch(error => {
        logger.warn('Failed to update stats', { shortCode: event.shortCode, error })
      })
      
      logger.debug('Click logged successfully', { shortCode: event.shortCode })
    } catch (error) {
      logger.error('Failed to log click', { event, error })
      // Don't throw - analytics failures shouldn't break redirects
    }
  }
  
  /**
   * Update aggregated statistics for a short code
   */
  private static async updateStats(shortCode: string): Promise<void> {
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    
    try {
      // Get current stats
      const currentStats = await db
        .select()
        .from(redirectStats)
        .where(eq(redirectStats.shortCode, shortCode))
        .limit(1)
      
      // Calculate click counts
      const [totalClicks, uniqueClicks, todayClicks, weekClicks, monthClicks] = await Promise.all([
        this.countClicks(shortCode),
        this.countUniqueClicks(shortCode),
        this.countClicksSince(shortCode, today),
        this.countClicksSince(shortCode, weekAgo),
        this.countClicksSince(shortCode, monthAgo),
      ])
      
      if (currentStats.length === 0) {
        // Create new stats entry
        await db.insert(redirectStats).values({
          shortCode,
          totalClicks,
          uniqueClicks,
          todayClicks,
          weekClicks,
          monthClicks,
          lastClickedAt: sql`current_timestamp`,
          updatedAt: sql`current_timestamp`,
        })
      } else {
        // Update existing stats
        await db
          .update(redirectStats)
          .set({
            totalClicks,
            uniqueClicks,
            todayClicks,
            weekClicks,
            monthClicks,
            lastClickedAt: sql`current_timestamp`,
            updatedAt: sql`current_timestamp`,
          })
          .where(eq(redirectStats.shortCode, shortCode))
      }
      
      logger.debug('Stats updated', { shortCode, totalClicks })
    } catch (error) {
      logger.error('Failed to update stats', { shortCode, error })
      throw error
    }
  }
  
  /**
   * Count total clicks for a short code
   */
  private static async countClicks(shortCode: string): Promise<number> {
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(clickLog)
      .where(eq(clickLog.shortCode, shortCode))
      .limit(1)
    
    return result[0]?.count || 0
  }
  
  /**
   * Count unique clicks for a short code
   */
  private static async countUniqueClicks(shortCode: string): Promise<number> {
    const result = await db
      .select({ count: sql<number>`count(distinct ip_address)` })
      .from(clickLog)
      .where(eq(clickLog.shortCode, shortCode))
      .limit(1)
    
    return result[0]?.count || 0
  }
  
  /**
   * Count clicks since a specific date
   */
  private static async countClicksSince(shortCode: string, date: Date): Promise<number> {
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(clickLog)
      .where(sql`${clickLog.shortCode} = ${shortCode} AND ${clickLog.clickedAt} >= ${date.toISOString()}`)
      .limit(1)
    
    return result[0]?.count || 0
  }
  
  /**
   * Hash IP address for privacy
   */
  private static hashIp(ip: string): string {
    // Simple hashing for privacy - in production, use a proper hashing algorithm
    return Buffer.from(ip).toString('base64').substring(0, 45)
  }
  
  /**
   * Clean old click logs (retention policy)
   */
  static async cleanOldLogs(retentionDays: number = 90): Promise<void> {
    try {
      const cutoffDate = new Date()
      cutoffDate.setDate(cutoffDate.getDate() - retentionDays)
      
      const result = await db
        .delete(clickLog)
        .where(sql`${clickLog.clickedAt} < ${cutoffDate}`)
      
      logger.info('Cleaned old click logs', { 
        deletedCount: 0, // Drizzle delete doesn't return count by default
        cutoffDate 
      })
    } catch (error) {
      logger.error('Failed to clean old logs', { error })
    }
  }
  
  /**
   * Get statistics for a short code
   */
  static async getStats(shortCode: string) {
    try {
      const stats = await db
        .select()
        .from(redirectStats)
        .where(eq(redirectStats.shortCode, shortCode))
        .limit(1)
      
      return stats[0] || null
    } catch (error) {
      logger.error('Failed to get stats', { shortCode, error })
      return null
    }
  }
  
  /**
   * Batch log multiple clicks (for bulk operations)
   */
  static async logClicksBatch(events: ClickEventData[]): Promise<void> {
    try {
      // Insert all click logs
      await db.insert(clickLog).values(
        events.map(event => ({
          shortCode: event.shortCode,
          originalUrl: event.originalUrl,
          ipAddress: this.hashIp(event.ipAddress),
          userAgent: event.userAgent,
          referer: event.referer,
          country: event.country,
          city: event.city,
          deviceType: event.deviceType,
          browser: event.browser,
          os: event.os,
          redirectTime: event.redirectTime,
        }))
      )
      
      // Update stats for each unique short code
      const uniqueShortCodes = [...new Set(events.map(e => e.shortCode))]
      await Promise.all(
        uniqueShortCodes.map(code => this.updateStats(code))
      )
      
      logger.info('Batch logged clicks', { count: events.length })
    } catch (error) {
      logger.error('Failed to batch log clicks', { error })
    }
  }
}

// Export singleton instance
export const analyticsLogger = AnalyticsLogger
