import { describe, expect, it } from '@jest/globals'

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:3000'

describe('URL Shortening E2E Tests', () => {
  let createdShortCode: string

  it('should load the home page', async () => {
    const response = await fetch(BASE_URL)
    expect(response.ok).toBe(true)
    const text = await response.text()
    expect(text).toContain('URL Shortener')
  })

  it('should create a short URL', async () => {
    const testUrl = 'https://www.example.com/very/long/url?with=parameters&and=more'
    
    const response = await fetch(`${BASE_URL}/api/urls`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ url: testUrl }),
    })

    expect(response.ok).toBe(true)
    const data = await response.json()
    
    expect(data).toHaveProperty('shortUrl')
    expect(data).toHaveProperty('shortCode')
    expect(data.shortUrl).toContain(`${BASE_URL}/`)
    
    createdShortCode = data.shortCode
  })

  it('should validate URL format', async () => {
    const response = await fetch(`${BASE_URL}/api/urls`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ url: 'not-a-valid-url' }),
    })

    expect(response.ok).toBe(false)
    const data = await response.json()
    expect(data).toHaveProperty('error')
  })

  it('should handle duplicate URLs gracefully', async () => {
    const testUrl = 'https://www.example.com/duplicate-test'
    
    // First request
    const response1 = await fetch(`${BASE_URL}/api/urls`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ url: testUrl }),
    })
    expect(response1.ok).toBe(true)
    
    // Second request with same URL
    const response2 = await fetch(`${BASE_URL}/api/urls`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ url: testUrl }),
    })
    
    expect(response2.ok).toBe(true)
    const data2 = await response2.json()
    expect(data2).toHaveProperty('shortUrl')
  })

  it('should enforce rate limiting', async () => {
    const testUrl = 'https://www.example.com/rate-limit-test'
    
    // Make multiple requests quickly
    const requests = Array.from({ length: 15 }, () =>
      fetch(`${BASE_URL}/api/urls`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url: `${testUrl}?id=${Math.random()}` }),
      })
    )

    const responses = await Promise.all(requests)
    
    // Some requests should be rate limited
    const rateLimitedResponses = responses.filter(r => r.status === 429)
    expect(rateLimitedResponses.length).toBeGreaterThan(0)
  })
})
