import { clickLog, dailyAnalytics, hourlyAnalytics, redirectStats } from '@/drizzle/schema';
import { db } from '@/lib/db';
import { endOfDay, startOfDay, subDays, subHours } from 'date-fns';
import { and, count, desc, eq, gte, lte, sql } from 'drizzle-orm';

// Aggregation service for processing analytics data
export class AggregationService {
  // Aggregate hourly data
  async aggregateHourlyData(hour?: Date): Promise<void> {
    const targetHour = hour || subHours(new Date(), 1); // Default to last hour
    const hourStart = new Date(targetHour);
    hourStart.setMinutes(0, 0, 0);
    const hourEnd = new Date(hourStart);
    hourEnd.setHours(hourStart.getHours() + 1);

    try {
      // Get all short codes with clicks in this hour
      const activeShortCodes = await db
        .select({
          shortCode: clickLog.shortCode,
        })
        .from(clickLog)
        .where(and(gte(clickLog.clickedAt, hourStart), lte(clickLog.clickedAt, hourEnd)))
        .groupBy(clickLog.shortCode);

      for (const { shortCode } of activeShortCodes) {
        await this.processHourlyForShortCode(shortCode, hourStart, hourEnd);
      }

      console.log(`Hourly aggregation completed for ${activeShortCodes.length} short codes`);
    } catch (error) {
      console.error('Hourly aggregation error:', error);
      throw error;
    }
  }

  // Aggregate daily data
  async aggregateDailyData(date?: Date): Promise<void> {
    const targetDate = date || subDays(new Date(), 1); // Default to yesterday
    const dayStart = startOfDay(targetDate);
    const dayEnd = endOfDay(targetDate);

    try {
      // Get all short codes with clicks on this day
      const activeShortCodes = await db
        .select({
          shortCode: clickLog.shortCode,
        })
        .from(clickLog)
        .where(and(gte(clickLog.clickedAt, dayStart), lte(clickLog.clickedAt, dayEnd)))
        .groupBy(clickLog.shortCode);

      for (const { shortCode } of activeShortCodes) {
        await this.processDailyForShortCode(shortCode, dayStart, dayEnd);
      }

      console.log(`Daily aggregation completed for ${activeShortCodes.length} short codes`);
    } catch (error) {
      console.error('Daily aggregation error:', error);
      throw error;
    }
  }

  // Update redirect stats (real-time updates)
  async updateRedirectStats(shortCode: string): Promise<void> {
    try {
      const now = new Date();
      const today = startOfDay(now);
      const weekAgo = subDays(today, 7);
      const monthAgo = subDays(today, 30);

      // Get counts for different time periods
      const [totalResult, todayResult, weekResult, monthResult, uniqueResult] = await Promise.all([
        db.select({ count: count() }).from(clickLog).where(eq(clickLog.shortCode, shortCode)),

        db
          .select({ count: count() })
          .from(clickLog)
          .where(and(eq(clickLog.shortCode, shortCode), gte(clickLog.clickedAt, today))),

        db
          .select({ count: count() })
          .from(clickLog)
          .where(and(eq(clickLog.shortCode, shortCode), gte(clickLog.clickedAt, weekAgo))),

        db
          .select({ count: count() })
          .from(clickLog)
          .where(and(eq(clickLog.shortCode, shortCode), gte(clickLog.clickedAt, monthAgo))),

        db
          .select({ count: count(sql`distinct ${clickLog.ipAddress}`) })
          .from(clickLog)
          .where(eq(clickLog.shortCode, shortCode)),
      ]);

      const totalClicks = totalResult[0]?.count || 0;
      const todayClicks = todayResult[0]?.count || 0;
      const weekClicks = weekResult[0]?.count || 0;
      const monthClicks = monthResult[0]?.count || 0;
      const uniqueClicks = uniqueResult[0]?.count || 0;

      // Update or insert redirect stats
      await db
        .insert(redirectStats)
        .values({
          shortCode,
          totalClicks,
          uniqueClicks,
          todayClicks,
          weekClicks,
          monthClicks,
          lastClickedAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: redirectStats.shortCode,
          set: {
            totalClicks,
            uniqueClicks,
            todayClicks,
            weekClicks,
            monthClicks,
            lastClickedAt: now,
            updatedAt: now,
          },
        });
    } catch (error) {
      console.error(`Error updating redirect stats for ${shortCode}:`, error);
      throw error;
    }
  }

  // Process hourly aggregation for a specific short code
  private async processHourlyForShortCode(
    shortCode: string,
    hourStart: Date,
    hourEnd: Date
  ): Promise<void> {
    try {
      // Get hourly statistics
      const [clicksResult, uniqueResult, activeUsersResult] = await Promise.all([
        db
          .select({ count: count() })
          .from(clickLog)
          .where(
            and(
              eq(clickLog.shortCode, shortCode),
              gte(clickLog.clickedAt, hourStart),
              lte(clickLog.clickedAt, hourEnd)
            )
          ),

        db
          .select({ count: count(sql`distinct ${clickLog.ipAddress}`) })
          .from(clickLog)
          .where(
            and(
              eq(clickLog.shortCode, shortCode),
              gte(clickLog.clickedAt, hourStart),
              lte(clickLog.clickedAt, hourEnd)
            )
          ),

        // Active users in last 5 minutes of the hour
        db
          .select({ count: count(sql`distinct ${clickLog.ipAddress}`) })
          .from(clickLog)
          .where(
            and(
              eq(clickLog.shortCode, shortCode),
              gte(clickLog.clickedAt, new Date(hourEnd.getTime() - 5 * 60 * 1000))
            )
          ),
      ]);

      const totalClicks = clicksResult[0]?.count || 0;
      const uniqueClicks = uniqueResult[0]?.count || 0;
      const activeUsers = activeUsersResult[0]?.count || 0;

      // Calculate average redirect time
      const avgRedirectTimeResult = await db
        .select({
          avgTime: sql<number>`AVG(${clickLog.redirectTime})`.mapWith(Number),
        })
        .from(clickLog)
        .where(
          and(
            eq(clickLog.shortCode, shortCode),
            gte(clickLog.clickedAt, hourStart),
            lte(clickLog.clickedAt, hourEnd),
            // Only count records with redirect time
            sql`${clickLog.redirectTime} is not null`
          )
        );

      const avgRedirectTime = avgRedirectTimeResult[0]?.avgTime
        ? Math.round(Number(avgRedirectTimeResult[0].avgTime))
        : null;

      // Insert or update hourly analytics
      await db
        .insert(hourlyAnalytics)
        .values({
          shortCode,
          hour: hourStart,
          totalClicks,
          uniqueClicks,
          activeUsers,
          avgRedirectTime,
          createdAt: new Date(),
        })
        .onConflictDoUpdate({
          target: [hourlyAnalytics.shortCode, hourlyAnalytics.hour],
          set: {
            totalClicks,
            uniqueClicks,
            activeUsers,
            avgRedirectTime,
            createdAt: new Date(),
          },
        });
    } catch (error) {
      console.error(`Error processing hourly data for ${shortCode}:`, error);
      throw error;
    }
  }

  // Process daily aggregation for a specific short code
  private async processDailyForShortCode(
    shortCode: string,
    dayStart: Date,
    dayEnd: Date
  ): Promise<void> {
    try {
      // Get daily statistics
      const [clicksResult, uniqueResult] = await Promise.all([
        db
          .select({ count: count() })
          .from(clickLog)
          .where(
            and(
              eq(clickLog.shortCode, shortCode),
              gte(clickLog.clickedAt, dayStart),
              lte(clickLog.clickedAt, dayEnd)
            )
          ),

        db
          .select({ count: count(sql`distinct ${clickLog.ipAddress}`) })
          .from(clickLog)
          .where(
            and(
              eq(clickLog.shortCode, shortCode),
              gte(clickLog.clickedAt, dayStart),
              lte(clickLog.clickedAt, dayEnd)
            )
          ),
      ]);

      const totalClicks = clicksResult[0]?.count || 0;
      const uniqueClicks = uniqueResult[0]?.count || 0;

      // Get device breakdown
      const deviceResult = await db
        .select({
          deviceType: clickLog.deviceType,
          count: count(),
        })
        .from(clickLog)
        .where(
          and(
            eq(clickLog.shortCode, shortCode),
            gte(clickLog.clickedAt, dayStart),
            lte(clickLog.clickedAt, dayEnd)
          )
        )
        .groupBy(clickLog.deviceType);

      const deviceBreakdown = {
        mobile: 0,
        desktop: 0,
        tablet: 0,
        bot: 0,
      };

      deviceResult.forEach(({ deviceType, count }) => {
        if (deviceType && deviceType in deviceBreakdown) {
          deviceBreakdown[deviceType as keyof typeof deviceBreakdown] = count;
        }
      });

      // Get browser breakdown
      const browserResult = await db
        .select({
          browser: clickLog.browser,
          count: count(),
        })
        .from(clickLog)
        .where(
          and(
            eq(clickLog.shortCode, shortCode),
            gte(clickLog.clickedAt, dayStart),
            lte(clickLog.clickedAt, dayEnd)
          )
        )
        .groupBy(clickLog.browser)
        .orderBy(desc(count()))
        .limit(5);

      const browserBreakdown: Record<string, number> = {};
      browserResult.forEach(({ browser, count }) => {
        if (browser) {
          browserBreakdown[browser] = count;
        }
      });

      // Get country breakdown
      const countryResult = await db
        .select({
          country: clickLog.country,
          count: count(),
        })
        .from(clickLog)
        .where(
          and(
            eq(clickLog.shortCode, shortCode),
            gte(clickLog.clickedAt, dayStart),
            lte(clickLog.clickedAt, dayEnd)
          )
        )
        .groupBy(clickLog.country)
        .orderBy(desc(count()))
        .limit(10);

      const countryBreakdown: Record<string, number> = {};
      countryResult.forEach(({ country, count }) => {
        if (country) {
          countryBreakdown[country] = count;
        }
      });

      // Get hourly distribution
      const hourlyResult = await db
        .select({
          hour: sql`EXTRACT(HOUR FROM ${clickLog.clickedAt})`.mapWith(Number),
          count: count(),
        })
        .from(clickLog)
        .where(
          and(
            eq(clickLog.shortCode, shortCode),
            gte(clickLog.clickedAt, dayStart),
            lte(clickLog.clickedAt, dayEnd)
          )
        )
        .groupBy(sql`EXTRACT(HOUR FROM ${clickLog.clickedAt})`)
        .orderBy(sql`EXTRACT(HOUR FROM ${clickLog.clickedAt})`);

      const hourlyDistribution = new Array(24).fill(0);
      hourlyResult.forEach(({ hour, count }) => {
        hourlyDistribution[Math.floor(Number(hour))] = count;
      });

      // Get referrer breakdown
      const referrerResult = await db
        .select({
          referer: clickLog.referer,
          count: count(),
        })
        .from(clickLog)
        .where(
          and(
            eq(clickLog.shortCode, shortCode),
            gte(clickLog.clickedAt, dayStart),
            lte(clickLog.clickedAt, dayEnd)
          )
        )
        .groupBy(clickLog.referer)
        .orderBy(desc(count()))
        .limit(10);

      const referrerBreakdown: Record<string, number> = {};
      referrerResult.forEach(({ referer, count }) => {
        const key = referer || 'direct';
        referrerBreakdown[key] = (referrerBreakdown[key] || 0) + count;
      });

      // Insert or update daily analytics
      await db
        .insert(dailyAnalytics)
        .values({
          shortCode,
          date: dayStart,
          totalClicks,
          uniqueClicks,
          deviceBreakdown,
          browserBreakdown,
          countryBreakdown,
          hourlyDistribution,
          referrerBreakdown,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: [dailyAnalytics.shortCode, dailyAnalytics.date],
          set: {
            totalClicks,
            uniqueClicks,
            deviceBreakdown,
            browserBreakdown,
            countryBreakdown,
            hourlyDistribution,
            referrerBreakdown,
            updatedAt: new Date(),
          },
        });
    } catch (error) {
      console.error(`Error processing daily data for ${shortCode}:`, error);
      throw error;
    }
  }

  // Cleanup old hourly data (keep only 90 days)
  async cleanupOldHourlyData(): Promise<void> {
    try {
      const cutoffDate = subDays(new Date(), 90);

      const deleteResult = await db
        .delete(hourlyAnalytics)
        .where(lte(hourlyAnalytics.hour, cutoffDate))
        .returning();

      console.log(`Cleaned up ${deleteResult.length} old hourly records`);
    } catch (error) {
      console.error('Error cleaning up old hourly data:', error);
      throw error;
    }
  }

  // Refresh materialized views
  async refreshMaterializedViews(): Promise<void> {
    try {
      // Note: This would be used if we had actual materialized views
      // For now, our aggregated tables serve the same purpose
      console.log('Materialized views refresh completed');
    } catch (error) {
      console.error('Error refreshing materialized views:', error);
      throw error;
    }
  }

  // Get aggregation status
  async getAggregationStatus(): Promise<{
    lastHourlyRun: Date | null;
    lastDailyRun: Date | null;
    pendingHourlyJobs: number;
    pendingDailyJobs: number;
  }> {
    try {
      // This would typically query a job queue table
      // For now, return mock data
      return {
        lastHourlyRun: new Date(),
        lastDailyRun: new Date(),
        pendingHourlyJobs: 0,
        pendingDailyJobs: 0,
      };
    } catch (error) {
      console.error('Error getting aggregation status:', error);
      throw error;
    }
  }
}

// Singleton instance
export const aggregationService = new AggregationService();

// Background job functions
export async function runHourlyAggregation(): Promise<void> {
  console.log('Starting hourly aggregation...');
  await aggregationService.aggregateHourlyData();
  console.log('Hourly aggregation completed');
}

export async function runDailyAggregation(): Promise<void> {
  console.log('Starting daily aggregation...');
  await aggregationService.aggregateDailyData();
  console.log('Daily aggregation completed');
}

export async function runCleanupJobs(): Promise<void> {
  console.log('Starting cleanup jobs...');
  await aggregationService.cleanupOldHourlyData();
  console.log('Cleanup jobs completed');
}
