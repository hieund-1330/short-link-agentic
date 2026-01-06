export interface SearchOptions {
  query: string
  limit?: number
  cursor?: string
}

export interface SearchResult<T> {
  items: T[]
  nextCursor?: string
  hasMore: boolean
  total?: number
  searchTime: number
}

export function sanitizeSearchQuery(query: string): string {
  return query
    .trim()
    .replace(/[<>]/g, '') // Remove potential HTML tags
    .slice(0, 100) // Limit length
}

export function isValidSearchQuery(query: string): boolean {
  const sanitized = sanitizeSearchQuery(query)
  return sanitized.length >= 1 && sanitized.length <= 100
}

export function createSearchResponse<T>(
  items: T[],
  searchTime: number,
  limit: number,
  hasMore: boolean,
  total?: number
): SearchResult<T> {
  const nextCursor = hasMore && items.length > 0 
    ? Buffer.from(JSON.stringify({ 
      id: (items[items.length - 1] as any).id,
      query 
    })).toString('base64')
    : undefined

  return {
    items,
    nextCursor,
    hasMore,
    total,
    searchTime
  }
}
