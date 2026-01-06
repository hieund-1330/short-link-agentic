import { NextRequest, NextResponse } from 'next/server'

// CORS configuration
const corsOptions = {
  origin: process.env.NODE_ENV === 'production' 
    ? (process.env.ALLOWED_ORIGINS?.split(',') || ['https://your-domain.com'])
    : ['http://localhost:3000', 'http://localhost:3001'],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'Accept',
    'Origin',
    'Access-Control-Request-Method',
    'Access-Control-Request-Headers'
  ],
  credentials: true,
  maxAge: 86400, // 24 hours
}

export function handleCORS(request: NextRequest, response?: NextResponse) {
  const origin = request.headers.get('origin')
  
  // Check if origin is allowed
  if (!origin || corsOptions.origin.includes(origin)) {
    const headers = {
      'Access-Control-Allow-Origin': origin || '*',
      'Access-Control-Allow-Methods': corsOptions.methods.join(', '),
      'Access-Control-Allow-Headers': corsOptions.allowedHeaders.join(', '),
      'Access-Control-Allow-Credentials': corsOptions.credentials.toString(),
      'Access-Control-Max-Age': corsOptions.maxAge.toString(),
    }
    
    if (response) {
      Object.entries(headers).forEach(([key, value]) => {
        response.headers.set(key, value)
      })
      return response
    }
    
    return new NextResponse(null, { headers })
  }
  
  return response
}

export function handleCORSOptions() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': corsOptions.origin.join(', '),
      'Access-Control-Allow-Methods': corsOptions.methods.join(', '),
      'Access-Control-Allow-Headers': corsOptions.allowedHeaders.join(', '),
      'Access-Control-Allow-Credentials': corsOptions.credentials.toString(),
      'Access-Control-Max-Age': corsOptions.maxAge.toString(),
    }
  })
}
