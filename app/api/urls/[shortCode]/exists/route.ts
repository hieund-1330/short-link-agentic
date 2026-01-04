import { createErrorResponse, ValidationError } from '@/lib/errors'
import { createRequestLogger } from '@/lib/logger'
import { rateLimiters } from '@/lib/rate-limit'
import { urlService } from '@/lib/services/url-service'
import { checkExistsSchema } from '@/lib/validators'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

export async function GET(
  request: NextRequest,
  { params }: { params: { shortCode: string } }
) {
  const logger = createRequestLogger(request)
  
  try {
    // Apply rate limiting
    await rateLimiters.globalAPI(request)
    
    // Validate short code parameter
    const validatedData = checkExistsSchema.parse({
      shortCode: params.shortCode
    })
    
    logger.info('Checking short code availability', { 
      shortCode: validatedData.shortCode 
    })
    
    // Check if short code exists
    const exists = await urlService.shortCodeExists(validatedData.shortCode)
    
    logger.info('Short code availability check result', { 
      shortCode: validatedData.shortCode,
      exists 
    })
    
    return NextResponse.json({
      shortCode: validatedData.shortCode,
      exists,
      available: !exists
    })
    
  } catch (error) {
    logger.error('Failed to check short code availability', { 
      shortCode: params.shortCode,
      error: error instanceof Error ? error.message : 'Unknown error' 
    })
    
    if (error instanceof z.ZodError) {
      return createErrorResponse(new ValidationError('Invalid short code: ' + error.errors.map((e: any) => e.message).join(', ')))
    }
    
    return createErrorResponse(error as any)
  }
}
