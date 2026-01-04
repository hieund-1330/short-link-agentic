import { NextResponse } from 'next/server'

// Base error class
export class AppError extends Error {
  public readonly statusCode: number
  public readonly code: string
  public readonly isOperational: boolean

  constructor(message: string, statusCode: number = 500, code: string = 'INTERNAL_ERROR') {
    super(message)
    this.statusCode = statusCode
    this.code = code
    this.isOperational = true

    if ((Error as any).captureStackTrace) {
      (Error as any).captureStackTrace(this, this.constructor)
    }
  }
}

// Specific error types
export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, 400, 'VALIDATION_ERROR')
  }
}

export class NotFoundError extends AppError {
  constructor(message: string = 'Resource not found') {
    super(message, 404, 'NOT_FOUND')
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 409, 'CONFLICT')
  }
}

export class RateLimitError extends AppError {
  constructor(message: string = 'Too many requests') {
    super(message, 429, 'RATE_LIMITED')
  }
}

export class DatabaseError extends AppError {
  constructor(message: string = 'Database operation failed') {
    super(message, 500, 'DATABASE_ERROR')
  }
}

export class CacheError extends AppError {
  constructor(message: string = 'Cache operation failed') {
    super(message, 500, 'CACHE_ERROR')
  }
}

// Error response formatter
export function formatErrorResponse(error: AppError) {
  return {
    error: {
      code: error.code,
      message: error.message,
    },
  }
}

// Handler for unknown errors
export function handleUnknownError(error: unknown): AppError {
  if (error instanceof AppError) {
    return error
  }

  if (error instanceof Error) {
    // Log the full error for debugging
    console.error('Unhandled error:', error)
    return new AppError('An unexpected error occurred', 500, 'INTERNAL_ERROR')
  }

  console.error('Unknown error type:', error)
  return new AppError('An unexpected error occurred', 500, 'INTERNAL_ERROR')
}

// Create error response
export function createErrorResponse(error: AppError) {
  const response = formatErrorResponse(error)
  
  return NextResponse.json(response, { 
    status: error.statusCode,
    headers: {
      'Content-Type': 'application/json',
    },
  })
}

// Async error wrapper
export function withErrorHandler<T extends any[], R>(
  fn: (...args: T) => Promise<R>
) {
  return async (...args: T): Promise<R> => {
    try {
      return await fn(...args)
    } catch (error) {
      throw handleUnknownError(error)
    }
  }
}
