import { NextRequest, NextResponse } from 'next/server'

export async function GET(
  request: NextRequest,
  { params }: { params: { shortCode: string } }
) {
  try {
    const { shortCode } = params
    
    // TODO: Implement URL lookup logic
    return NextResponse.json({ 
      message: 'URL lookup endpoint - TODO',
      shortCode 
    }, { status: 200 })
  } catch (error) {
    console.error('Error looking up URL:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
