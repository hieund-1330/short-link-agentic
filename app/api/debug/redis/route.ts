import { cacheKeys } from '@/lib/redis';
import { RedisUtils } from '@/lib/utils/redis-utils';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  // Only allow in development or with admin rights
  if (process.env.NODE_ENV === 'production') {
    // Add authentication check here if needed
    // const user = await requireAuth(request);
    // if (!user?.isAdmin) {
    //   return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    // }
  }

  const { searchParams } = new URL(request.url);
  const shortCode = searchParams.get('shortCode');

  if (!shortCode) {
    return NextResponse.json({ 
      error: 'Missing shortCode parameter',
      usage: 'GET /api/debug/redis?shortCode=abc123'
    }, { status: 400 });
  }

  try {
    const urlKey = cacheKeys.url(shortCode);
    const statsKey = cacheKeys.stats(shortCode);
    
    // Check current status
    const urlExists = await RedisUtils.exists(urlKey);
    const statsExists = await RedisUtils.exists(statsKey);
    const urlTTL = await RedisUtils.getTTL(urlKey);
    const statsTTL = await RedisUtils.getTTL(statsKey);
    
    // Try to delete and verify
    const urlDeleteResult = await RedisUtils.deleteAndVerify(urlKey);
    const statsDeleteResult = await RedisUtils.deleteAndVerify(statsKey);
    
    return NextResponse.json({
      shortCode,
      keys: {
        url: {
          key: urlKey,
          existed: urlDeleteResult.existed,
          deleted: urlDeleteResult.deleted,
          ttl: urlTTL
        },
        stats: {
          key: statsKey,
          existed: statsDeleteResult.existed,
          deleted: statsDeleteResult.deleted,
          ttl: statsTTL
        }
      },
      summary: {
        totalKeys: 2,
        deletedSuccessfully: (urlDeleteResult.deleted ? 1 : 0) + (statsDeleteResult.deleted ? 1 : 0),
        allDeleted: urlDeleteResult.deleted && statsDeleteResult.deleted
      }
    });
  } catch (error) {
    console.error('Debug endpoint error:', error);
    return NextResponse.json({
      error: 'Internal server error',
      message: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const pattern = searchParams.get('pattern');

  if (!pattern) {
    return NextResponse.json({ 
      error: 'Missing pattern parameter',
      usage: 'DELETE /api/debug/redis?pattern=link:*'
    }, { status: 400 });
  }

  try {
    const result = await RedisUtils.deletePatternAndVerify(pattern);
    
    return NextResponse.json({
      pattern,
      deletedCount: result.deletedCount,
      verified: result.verified,
      message: result.verified 
        ? 'All keys deleted successfully' 
        : 'Some keys may still exist'
    });
  } catch (error) {
    console.error('Debug delete endpoint error:', error);
    return NextResponse.json({
      error: 'Internal server error',
      message: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
