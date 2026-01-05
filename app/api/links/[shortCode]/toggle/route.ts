import { LinkService } from '@/lib/services/link-service'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

// Toggle schema
const toggleSchema = z.object({
  active: z.boolean()
})

// POST /api/links/[shortCode]/toggle - Toggle link status
export async function POST(
  request: NextRequest,
  { params }: { params: { shortCode: string } }
) {
  try {
    const { shortCode } = params
    const body = await request.json()
    
    // Validate request body
    const { active } = toggleSchema.parse(body)
    
    // Get client metadata for activity logging
    const metadata = {
      ipAddress: request.ip || request.headers.get('x-forwarded-for') || 'unknown',
      userAgent: request.headers.get('user-agent') || undefined
    }
    
    const updatedLink = await LinkService.toggleLink(shortCode, active, metadata)
    
    if (!updatedLink) {
      return NextResponse.json(
        { 
          error: 'Link not found',
          code: 'NOT_FOUND',
          timestamp: new Date().toISOString()
        },
        { status: 404 }
      )
    }
    
    return NextResponse.json(updatedLink)
  } catch (error) {
    console.error('Error in POST /api/links/[shortCode]/toggle:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          error: 'Invalid request data',
          details: error.errors,
          code: 'INVALID_DATA',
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
