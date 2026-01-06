import { logger } from '@/lib/logger';
import { connectRedis, redis } from '@/lib/redis';

/**
 * Utility functions to verify Redis operations
 */
export class RedisUtils {
  /**
   * Check if a key exists in Redis
   */
  static async exists(key: string): Promise<boolean> {
    try {
      await connectRedis();
      const result = await redis.exists(key);
      return result === 1;
    } catch (error) {
      logger.error('Failed to check key existence', { key, error });
      return false;
    }
  }

  /**
   * Delete a key and verify it was deleted
   */
  static async deleteAndVerify(key: string): Promise<{ deleted: boolean; existed: boolean }> {
    try {
      await connectRedis();
      
      // Check if key exists before deletion
      const existed = await this.exists(key);
      
      // Delete the key
      const deletedCount = await redis.del(key);
      const deleted = deletedCount > 0;
      
      // Verify it's actually gone
      const stillExists = await this.exists(key);
      
      if (deleted && stillExists) {
        logger.error('Key deletion failed - key still exists', { key });
      }
      
      return {
        deleted,
        existed
      };
    } catch (error) {
      logger.error('Failed to delete and verify key', { key, error });
      return {
        deleted: false,
        existed: false
      };
    }
  }

  /**
   * Get TTL of a key
   */
  static async getTTL(key: string): Promise<number> {
    try {
      await connectRedis();
      return await redis.ttl(key);
    } catch (error) {
      logger.error('Failed to get TTL', { key, error });
      return -1;
    }
  }

  /**
   * Get key type
   */
  static async getType(key: string): Promise<string | null> {
    try {
      await connectRedis();
      return await redis.type(key);
    } catch (error) {
      logger.error('Failed to get key type', { key, error });
      return null;
    }
  }

  /**
   * Check if key was successfully deleted by checking before and after
   */
  static async verifyDeletion(keys: string[]): Promise<{ success: string[]; failed: string[] }> {
    const success: string[] = [];
    const failed: string[] = [];
    
    for (const key of keys) {
      const existedBefore = await this.exists(key);
      
      if (existedBefore) {
        const { deleted } = await this.deleteAndVerify(key);
        if (deleted) {
          success.push(key);
        } else {
          failed.push(key);
        }
      } else {
        // Key didn't exist, which is also a success
        success.push(key);
      }
    }
    
    return { success, failed };
  }

  /**
   * Get all keys matching a pattern
   */
  static async getKeysByPattern(pattern: string): Promise<string[]> {
    try {
      await connectRedis();
      return await redis.keys(pattern);
    } catch (error) {
      logger.error('Failed to get keys by pattern', { pattern, error });
      return [];
    }
  }

  /**
   * Delete all keys matching a pattern and verify
   */
  static async deletePatternAndVerify(pattern: string): Promise<{ deletedCount: number; verified: boolean }> {
    try {
      const keys = await this.getKeysByPattern(pattern);
      
      if (keys.length === 0) {
        return { deletedCount: 0, verified: true };
      }
      
      // Delete all keys
      const deletedCount = await redis.del(keys);
      
      // Verify all keys are gone
      const remainingKeys = await this.getKeysByPattern(pattern);
      const verified = remainingKeys.length === 0;
      
      if (!verified) {
        logger.error('Some keys still exist after deletion', { 
          pattern, 
          deletedCount, 
          remainingCount: remainingKeys.length,
          remainingKeys 
        });
      }
      
      return { deletedCount, verified };
    } catch (error) {
      logger.error('Failed to delete pattern and verify', { pattern, error });
      return { deletedCount: 0, verified: false };
    }
  }
}
