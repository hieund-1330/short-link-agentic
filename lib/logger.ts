import { NextRequest } from 'next/server'

// Log levels
export enum LogLevel {
  ERROR = 'error',
  WARN = 'warn',
  INFO = 'info',
  DEBUG = 'debug',
}

// Log entry interface
interface LogEntry {
  level: LogLevel
  message: string
  timestamp: string
  context?: Record<string, any>
  requestId?: string
  userId?: string
  ip?: string
  userAgent?: string
  path?: string
  method?: string
  statusCode?: number
  duration?: number
}

// Logger configuration
const LOG_CONFIG = {
  level: process.env.NODE_ENV === 'production' ? LogLevel.INFO : LogLevel.DEBUG,
  enableConsole: true,
  enableFile: false, // Enable file logging in production
  maxLogSize: 10 * 1024 * 1024, // 10MB
  logRetentionDays: 30,
}

// Color codes for console output
const COLORS = {
  [LogLevel.ERROR]: '\x1b[31m', // Red
  [LogLevel.WARN]: '\x1b[33m', // Yellow
  [LogLevel.INFO]: '\x1b[36m', // Cyan
  [LogLevel.DEBUG]: '\x1b[37m', // White
  RESET: '\x1b[0m',
}

// Check if log level should be logged
function shouldLog(level: LogLevel): boolean {
  const levels = [LogLevel.ERROR, LogLevel.WARN, LogLevel.INFO, LogLevel.DEBUG]
  const currentLevelIndex = levels.indexOf(LOG_CONFIG.level)
  const messageLevelIndex = levels.indexOf(level)
  return messageLevelIndex <= currentLevelIndex
}

// Format log entry
function formatLogEntry(entry: LogEntry): string {
  const contextStr = entry.context ? ` ${JSON.stringify(entry.context)}` : ''
  const durationStr = entry.duration ? ` ${entry.duration}ms` : ''
  
  return JSON.stringify({
    level: entry.level,
    message: entry.message,
    timestamp: entry.timestamp,
    requestId: entry.requestId,
    userId: entry.userId,
    ip: entry.ip,
    userAgent: entry.userAgent,
    path: entry.path,
    method: entry.method,
    statusCode: entry.statusCode,
    duration: entry.duration,
    context: entry.context,
  })
}

// Console logger
function logToConsole(entry: LogEntry): void {
  if (!LOG_CONFIG.enableConsole) return
  
  const color = COLORS[entry.level]
  const reset = COLORS.RESET
  const durationStr = entry.duration ? ` (${entry.duration}ms)` : ''
  
  console.log(
    `${color}[${entry.level.toUpperCase()}]${reset} ${entry.timestamp} - ${entry.message}${durationStr}`
  )
  
  if (entry.context) {
    console.log('  Context:', entry.context)
  }
}

// Main logger class
export class Logger {
  private requestId?: string
  private context: Record<string, any> = {}
  
  constructor(requestId?: string) {
    this.requestId = requestId
  }
  
  // Add context to all subsequent logs
  withContext(context: Record<string, any>): Logger {
    const logger = new Logger(this.requestId)
    logger.context = { ...this.context, ...context }
    return logger
  }
  
  // Create child logger with additional context
  child(context: Record<string, any>): Logger {
    return this.withContext(context)
  }
  
  // Log methods
  error(message: string, context?: Record<string, any>): void {
    this.log(LogLevel.ERROR, message, context)
  }
  
  warn(message: string, context?: Record<string, any>): void {
    this.log(LogLevel.WARN, message, context)
  }
  
  info(message: string, context?: Record<string, any>): void {
    this.log(LogLevel.INFO, message, context)
  }
  
  debug(message: string, context?: Record<string, any>): void {
    this.log(LogLevel.DEBUG, message, context)
  }
  
  protected log(level: LogLevel, message: string, context?: Record<string, any>): void {
    if (!shouldLog(level)) return
    
    const entry: LogEntry = {
      level,
      message,
      timestamp: new Date().toISOString(),
      requestId: this.requestId,
      context: { ...this.context, ...context },
    }
    
    logToConsole(entry)
    
    // TODO: Add file logging, external logging service, etc.
  }
}

// Request logger helper
export function createRequestLogger(request: NextRequest): Logger {
  const requestId = crypto.randomUUID()
  const logger = new Logger(requestId)
  
  return logger.withContext({
    ip: request.headers.get('x-forwarded-for') || 
        request.headers.get('x-real-ip') || 
        'unknown',
    userAgent: request.headers.get('user-agent') || 'unknown',
    path: request.nextUrl.pathname,
    method: request.method,
  })
}

// API route logging helper
export function logApiRoute(
  request: NextRequest,
  statusCode: number,
  duration: number,
  logger?: Logger
): void {
  const requestLogger = logger || createRequestLogger(request)
  
  const message = statusCode >= 400 
    ? `API ${request.method} ${request.nextUrl.pathname} failed with ${statusCode}`
    : `API ${request.method} ${request.nextUrl.pathname} completed`
  
  if (statusCode >= 500) {
    requestLogger.error(message, { statusCode })
  } else if (statusCode >= 400) {
    requestLogger.warn(message, { statusCode })
  } else {
    requestLogger.info(message, { statusCode })
  }
}

// Database query logger
export function logQuery(
  query: string,
  duration: number,
  logger?: Logger
): void {
  const queryLogger = logger || new Logger()
  
  queryLogger.debug('Database query executed', {
    query: query.substring(0, 100) + (query.length > 100 ? '...' : ''),
    duration,
  })
}

// Cache operation logger
export function logCacheOperation(
  operation: 'hit' | 'miss' | 'set' | 'delete',
  key: string,
  logger?: Logger
): void {
  const cacheLogger = logger || new Logger()
  
  cacheLogger.debug(`Cache ${operation}`, { key })
}

// Performance logger
export function logPerformance(
  operation: string,
  duration: number,
  context?: Record<string, any>,
  logger?: Logger
): void {
  const perfLogger = logger || new Logger()
  
  const level = duration > 1000 ? LogLevel.WARN : LogLevel.DEBUG
  
  perfLogger.debug(`Performance: ${operation}`, {
    operation,
    duration,
    ...context,
  })
}

// Security event logger
export function logSecurityEvent(
  event: string,
  severity: 'low' | 'medium' | 'high',
  context?: Record<string, any>,
  logger?: Logger
): void {
  const securityLogger = logger || new Logger()
  
  securityLogger.warn(`Security event: ${event}`, {
    event,
    severity,
    ...context,
  })
}

// Business event logger
export function logBusinessEvent(
  event: string,
  userId?: string,
  context?: Record<string, any>,
  logger?: Logger
): void {
  const businessLogger = logger || new Logger()
  
  businessLogger.info(`Business event: ${event}`, {
    event,
    userId,
    ...context,
  })
}

// Default logger instance
export const logger = new Logger()

// Logger subclass for request handling
class RequestLogger extends Logger {
  public log(level: LogLevel, message: string, context?: Record<string, any>): void {
    super.log(level, message, context)
  }
}

// Log request middleware helper
export function withRequestLogging<T extends any[], R>(
  handler: (...args: T) => Promise<R>,
  logger?: Logger
) {
  return async (...args: T): Promise<R> => {
    const start = Date.now()
    const request = args[0] as NextRequest
    
    const requestLogger = logger || createRequestLogger(request)
    
    try {
      const result = await handler(...args)
      const duration = Date.now() - start
      
      logApiRoute(request, 200, duration, requestLogger)
      
      return result
    } catch (error) {
      const duration = Date.now() - start
      
      requestLogger.error('Request failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
        duration,
      })
      
      throw error
    }
  }
}

// Export log levels for external use
export { LOG_CONFIG }
