export interface PaginationOptions {
  limit?: number
  cursor?: string
  sort?: string
  order?: 'asc' | 'desc'
}

export interface PaginationResult<T> {
  items: T[]
  nextCursor?: string
  prevCursor?: string
  hasMore: boolean
  hasPrevious: boolean
  total?: number
}

export interface CursorInfo {
  id: number
  createdAt: Date
}

export function encodeCursor(info: CursorInfo): string {
  return Buffer.from(JSON.stringify(info)).toString('base64')
}

export function decodeCursor(cursor: string): CursorInfo {
  try {
    const decoded = Buffer.from(cursor, 'base64').toString('utf-8')
    return JSON.parse(decoded)
  } catch (error) {
    throw new Error('Invalid cursor format')
  }
}

export function createPaginationResponse<T>(
  items: T[],
  limit: number,
  hasMore: boolean,
  total?: number
): PaginationResult<T> {
  const nextCursor = hasMore && items.length > 0 
    ? encodeCursor({ id: (items[items.length - 1] as any).id, createdAt: (items[items.length - 1] as any).createdAt })
    : undefined

  return {
    items,
    nextCursor,
    prevCursor: undefined, // Can be implemented for backward pagination
    hasMore,
    hasPrevious: false, // Can be implemented for backward pagination
    total
  }
}

export function getPaginationLimit(limit?: number): number {
  if (!limit) return 20
  if (limit < 1) return 1
  if (limit > 100) return 100
  return limit
}
