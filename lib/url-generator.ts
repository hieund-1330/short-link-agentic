import { eq } from 'drizzle-orm'
import { nanoid } from 'nanoid'
import { shortUrls } from '../drizzle/schema'
import { db } from './db'

// Base62 character set for short codes
const BASE62_CHARS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
const SHORT_CODE_LENGTH = 6
const MAX_RETRIES = 10

// Generate a random short code using Base62
export function generateShortCode(length: number = SHORT_CODE_LENGTH): string {
  return nanoid(length)
}

// Alternative: Base62 encoding from number
export function encodeToBase62(num: number): string {
  if (num === 0) return BASE62_CHARS[0]
  
  let result = ''
  let n = num
  
  while (n > 0) {
    result = BASE62_CHARS[n % 62] + result
    n = Math.floor(n / 62)
  }
  
  return result.padStart(SHORT_CODE_LENGTH, '0')
}

// Decode Base62 to number
export function decodeFromBase62(str: string): number {
  let result = 0
  
  for (let i = 0; i < str.length; i++) {
    const char = str[i]
    const power = str.length - 1 - i
    result += BASE62_CHARS.indexOf(char) * Math.pow(62, power)
  }
  
  return result
}

// Check if short code exists in database
export async function shortCodeExists(shortCode: string): Promise<boolean> {
  try {
    const result = await db
      .select({ id: shortUrls.id })
      .from(shortUrls)
      .where(eq(shortUrls.shortCode, shortCode))
      .limit(1)
    
    return result.length > 0
  } catch (error) {
    console.error('Error checking short code existence:', error)
    throw new Error('Failed to check short code existence')
  }
}

// Check if custom alias exists
export async function customAliasExists(alias: string): Promise<boolean> {
  try {
    const result = await db
      .select({ id: shortUrls.id })
      .from(shortUrls)
      .where(eq(shortUrls.customAlias, alias))
      .limit(1)
    
    return result.length > 0
  } catch (error) {
    console.error('Error checking custom alias existence:', error)
    throw new Error('Failed to check custom alias existence')
  }
}

// Generate unique short code with collision handling
export async function generateUniqueShortCode(
  customAlias?: string
): Promise<string> {
  // If custom alias is provided, validate it
  if (customAlias) {
    const exists = await customAliasExists(customAlias)
    if (exists) {
      throw new Error('Custom alias already exists')
    }
    return customAlias
  }
  
  // Generate random short code until unique
  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    const shortCode = generateShortCode(SHORT_CODE_LENGTH)
    
    const exists = await shortCodeExists(shortCode)
    if (!exists) {
      return shortCode
    }
  }
  
  // If we couldn't generate a unique code, try with longer length
  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    const shortCode = generateShortCode(SHORT_CODE_LENGTH + 2)
    
    const exists = await shortCodeExists(shortCode)
    if (!exists) {
      return shortCode
    }
  }
  
  throw new Error('Failed to generate unique short code after multiple attempts')
}

// Generate short code from timestamp (alternative method)
export function generateFromTimestamp(): string {
  const timestamp = Date.now()
  const base62 = encodeToBase62(timestamp)
  
  // Take last 6 characters or pad if needed
  if (base62.length >= SHORT_CODE_LENGTH) {
    return base62.slice(-SHORT_CODE_LENGTH)
  }
  
  return base62.padStart(SHORT_CODE_LENGTH, '0')
}

// Validate short code format
export function isValidShortCode(shortCode: string): boolean {
  return /^[a-zA-Z0-9]{6}$/.test(shortCode)
}

// Validate custom alias format
export function isValidCustomAlias(alias: string): boolean {
  return /^[a-zA-Z0-9_-]{3,20}$/.test(alias)
}

// Generate multiple short codes for bulk operations
export async function generateMultipleShortCodes(count: number): Promise<string[]> {
  const codes: string[] = []
  const existingCodes = new Set<string>()
  
  // Batch check existing codes to reduce database queries
  for (let i = 0; i < count; i++) {
    let unique = false
    let attempts = 0
    
    while (!unique && attempts < MAX_RETRIES) {
      const code = generateShortCode(SHORT_CODE_LENGTH)
      
      if (!existingCodes.has(code)) {
        // Check in database
        const exists = await shortCodeExists(code)
        if (!exists) {
          codes.push(code)
          existingCodes.add(code)
          unique = true
        }
      }
      
      attempts++
    }
    
    if (!unique) {
      throw new Error(`Failed to generate unique short code for batch generation`)
    }
  }
  
  return codes
}

// Calculate total possible combinations
export function calculateTotalCombinations(length: number = SHORT_CODE_LENGTH): number {
  return Math.pow(62, length)
}

// Estimate collision probability
export function estimateCollisionProbability(
  existingCodes: number,
  newCodes: number,
  space: number = calculateTotalCombinations()
): number {
  // Birthday problem approximation
  if (existingCodes + newCodes > space) return 1
  
  let probability = 0
  for (let i = 0; i < newCodes; i++) {
    probability += (existingCodes + i) / space
  }
  
  return Math.min(probability, 1)
}
