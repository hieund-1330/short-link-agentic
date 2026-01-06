import { z } from 'zod'

// URL validation regex
const URL_REGEX = /^https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)$/

// Custom alias validation - alphanumeric, hyphen, underscore
const ALIAS_REGEX = /^[a-zA-Z0-9_-]{3,20}$/

// Short code validation - exactly 6 characters, Base62
const SHORT_CODE_REGEX = /^[a-zA-Z0-9]{6}$/

// Create URL schema
export const createUrlSchema = z.object({
  originalUrl: z
    .string()
    .min(1, 'URL is required')
    .max(2048, 'URL must be less than 2048 characters')
    .regex(URL_REGEX, 'Invalid URL format'),
  customAlias: z
    .string()
    .regex(ALIAS_REGEX, 'Custom alias must be 3-20 characters, alphanumeric, hyphen, or underscore')
    .optional()
    .or(z.literal('')),
})

// URL lookup schema
export const getUrlSchema = z.object({
  shortCode: z
    .string()
    .min(3, 'Short code must be at least 3 characters')
    .max(20, 'Short code must be at most 20 characters')
    .regex(/^[a-zA-Z0-9_-]+$/, 'Invalid short code format'),
})

// Check existence schema
export const checkExistsSchema = z.object({
  shortCode: z
    .string()
    .min(3, 'Short code must be at least 3 characters')
    .max(20, 'Short code must be at most 20 characters')
    .regex(/^[a-zA-Z0-9_-]+$/, 'Invalid short code format'),
})

// Update URL schema (for future features)
export const updateUrlSchema = z.object({
  originalUrl: z
    .string()
    .min(1, 'URL is required')
    .max(2048, 'URL must be less than 2048 characters')
    .regex(URL_REGEX, 'Invalid URL format')
    .optional(),
  customAlias: z
    .string()
    .regex(ALIAS_REGEX, 'Custom alias must be 3-20 characters, alphanumeric, hyphen, or underscore')
    .optional()
    .or(z.literal('')),
  isActive: z.boolean().optional(),
})

// Pagination schema
export const paginationSchema = z.object({
  page: z
    .string()
    .transform(Number)
    .pipe(z.number().int().min(1).default(1))
    .optional(),
  limit: z
    .string()
    .transform(Number)
    .pipe(z.number().int().min(1).max(100).default(20))
    .optional(),
})

// Query parameters schema
export const urlQuerySchema = paginationSchema.extend({
  search: z.string().optional(),
  sortBy: z.enum(['createdAt', 'clickCount']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
})

// Type exports
export type CreateUrlInput = z.infer<typeof createUrlSchema>
export type GetUrlInput = z.infer<typeof getUrlSchema>
export type CheckExistsInput = z.infer<typeof checkExistsSchema>
export type UpdateUrlInput = z.infer<typeof updateUrlSchema>
export type UrlQueryInput = z.infer<typeof urlQuerySchema>

// Validation helpers
export function validateUrl(url: string): boolean {
  return URL_REGEX.test(url)
}

export function validateAlias(alias: string): boolean {
  return ALIAS_REGEX.test(alias)
}

export function validateShortCode(shortCode: string): boolean {
  return SHORT_CODE_REGEX.test(shortCode)
}

// Sanitization helpers
export function sanitizeUrl(url: string): string {
  return url.trim()
}

export function sanitizeAlias(alias: string): string {
  return alias.trim().toLowerCase()
}

// Error messages
export const VALIDATION_ERRORS = {
  INVALID_URL: 'Invalid URL format',
  URL_TOO_LONG: 'URL must be less than 2048 characters',
  INVALID_ALIAS: 'Custom alias must be 3-20 characters, alphanumeric, hyphen, or underscore',
  ALIAS_TAKEN: 'This custom alias is already in use',
  INVALID_SHORT_CODE: 'Invalid short code format',
  SHORT_CODE_NOT_FOUND: 'Short URL not found',
} as const
