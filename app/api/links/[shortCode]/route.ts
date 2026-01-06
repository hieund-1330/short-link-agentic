import { LinkService } from '@/lib/services/link-service'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

// Update schema for validation
const updateSchema = z.object({
  title: z.string().max(200).optional(),
  description: z.string().max(500).optional(),
  tags: z.array(z.string().max(30)).max(10).optional(),
  expiresAt: z.string().datetime().optional(),
  isActive: z.boolean().optional()
})

// GET /api/links/[shortCode] - Get link details
export async function GET(
  request: NextRequest,
  { params }: { params: { shortCode: string } }
) {
  try {
    const { shortCode } = params
    
    // Validate short code format
    if (!/^[a-zA-Z0-9]{4,10}$/.test(shortCode)) {
      return NextResponse.json(
        { 
          error: 'Invalid short code format',
          code: 'INVALID_SHORT_CODE',
          timestamp: new Date().toISOString()
        },
        { status: 400 }
      )
    }
    
    const link = await LinkService.getLink(shortCode)
    
    if (!link) {
      return NextResponse.json(
        { 
          error: 'Link not found',
          code: 'NOT_FOUND',
          timestamp: new Date().toISOString()
        },
        { status: 404 }
      )
    }
    
    return NextResponse.json(link)
  } catch (error) {
    console.error('Error in GET /api/links/[shortCode]:', error)
    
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

// PUT /api/links/[shortCode] - Update link
export async function PUT(
  request: NextRequest,
  { params }: { params: { shortCode: string } }
) {
  try {
    const { shortCode } = params
    const body = await request.json()
    
    // Validate request body
    const updateData = updateSchema.parse(body)
    
    // Convert expiresAt to Date if provided
    const processedUpdateData: any = { ...updateData }
    if (updateData.expiresAt) {
      processedUpdateData.expiresAt = new Date(updateData.expiresAt)
    }
    
    // Get client metadata for activity logging
    const metadata = {
      ipAddress: request.ip || request.headers.get('x-forwarded-for') || 'unknown',
      userAgent: request.headers.get('user-agent') || undefined
    }
    
    const updatedLink = await LinkService.updateLink(shortCode, processedUpdateData, metadata)
    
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
    console.error('Error in PUT /api/links/[shortCode]:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          error: 'Invalid update data',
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

// DELETE /api/links/[shortCode] - Soft delete link
export async function DELETE(
  request: NextRequest,
  { params }: { params: { shortCode: string } }
) {
  try {
    const { shortCode } = params
    
    // Get client metadata for activity logging
    const metadata = {
      ipAddress: request.ip || request.headers.get('x-forwarded-for') || 'unknown',
      userAgent: request.headers.get('user-agent') || undefined
    }
    
    const result = await LinkService.deleteLinkByShortCode(shortCode, metadata)
    
    return NextResponse.json(result)
  } catch (error) {
    console.error('Error in DELETE /api/links/[shortCode]:', error)
    
    if (error instanceof Error && error.message === 'Link not found') {
      return NextResponse.json(
        { 
          error: 'Link not found',
          code: 'NOT_FOUND',
          timestamp: new Date().toISOString()
        },
        { status: 404 }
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
