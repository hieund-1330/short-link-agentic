import { LinkService } from '@/lib/services/link-service'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

// Query schema for validation
const querySchema = z.object({
  limit: z.coerce.number().min(1).max(100).optional().default(20),
  cursor: z.string().optional(),
  sort: z.enum(['createdAt', 'totalClicks', 'lastClickedAt', 'title']).optional().default('createdAt'),
  order: z.enum(['asc', 'desc']).optional().default('desc'),
  active: z.coerce.boolean().optional(),
  search: z.string().min(1).max(100).optional()
})

// GET /api/links - Get list of links
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    
    // Validate query parameters
    const query = querySchema.parse(Object.fromEntries(searchParams.entries()))
    
    // Get links using service
    const result = await LinkService.getLinks(query)
    
    return NextResponse.json(result)
  } catch (error) {
    console.error('Error in GET /api/links:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          error: 'Invalid query parameters',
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
