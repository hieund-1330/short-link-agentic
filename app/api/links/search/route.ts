import { LinkService } from '@/lib/services/link-service'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

// Search query schema
const searchSchema = z.object({
  q: z.string().min(1).max(100),
  limit: z.coerce.number().min(1).max(50).optional().default(20),
  cursor: z.string().optional(),
  sort: z.enum(['createdAt', 'totalClicks', 'lastClickedAt', 'title']).optional().default('createdAt'),
  order: z.enum(['asc', 'desc']).optional().default('desc')
})

// GET /api/links/search - Search links
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    
    // Validate query parameters
    const query = searchSchema.parse(Object.fromEntries(searchParams.entries()))
    
    // Search links using service
    const result = await LinkService.getLinks({
      search: query.q,
      limit: query.limit,
      cursor: query.cursor,
      sort: query.sort,
      order: query.order
    })
    
    return NextResponse.json(result)
  } catch (error) {
    console.error('Error in GET /api/links/search:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          error: 'Invalid search parameters',
          details: error.errors,
          code: 'INVALID_PARAMS',
          timestamp: new Date().toISOString()
        },
        { status: 400 }
      )
    }
    
    return NextResponse.json(
      { 
        error: 'Internal server error',
        code: 'INTERNAL_ERROR',
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    )
  }
}
