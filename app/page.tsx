'use client'

import { Button } from '@/components/ui/button'
import { UrlForm } from '@/components/url-form'
import { analytics } from '@/lib/analytics'
import { Check, Copy, ExternalLink } from 'lucide-react'
import { useEffect, useState } from 'react'

interface ShortUrlResult {
  id: string
  shortCode: string
  shortUrl: string
  originalUrl: string
  customAlias?: string
  createdAt: string
}

export default function Home() {
  const [result, setResult] = useState<ShortUrlResult | null>(null)
  const [copied, setCopied] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  // Initialize analytics
  useEffect(() => {
    analytics.init()
  }, [])

  const handleSubmit = async (data: { originalUrl: string; customAlias?: string }) => {
    setIsLoading(true)
    setResult(null)
    
    try {
      const response = await fetch('/api/urls', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || 'Failed to create short URL')
      }

      const shortUrl = await response.json()
      setResult(shortUrl)
      
      // Track URL creation
      analytics.trackUrlCreated(shortUrl.shortCode, !!shortUrl.customAlias)
    } catch (error: any) {
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
      
      // Track copy to clipboard
      analytics.trackCopyToClipboard(text)
    } catch (error) {
      console.error('Failed to copy:', error)
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8 sm:mb-12">
            <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              Short Link Agentic
            </h1>
            <p className="text-base sm:text-lg text-gray-600 px-4">
              Create short links with custom aliases
            </p>
          </div>

          {/* URL Form Card */}
          <div className="bg-white rounded-lg shadow-lg p-6 sm:p-8">
            <UrlForm onSubmit={handleSubmit} isLoading={isLoading} />

            {/* Result Display */}
            {result && (
              <div className="mt-6 sm:mt-8 p-4 sm:p-6 bg-gray-50 rounded-lg">
                <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-3 sm:mb-4">
                  Your short URL is ready!
                </h3>
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-white rounded border">
                    <span className="text-sm text-gray-600 truncate flex-1">
                      {result.shortUrl}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(result.shortUrl)}
                      className="ml-2"
                    >
                      {copied ? (
                        <Check className="h-4 w-4 text-green-600" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-500">
                      Original URL:
                    </span>
                    <a
                      href={result.originalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-blue-600 hover:underline flex items-center gap-1"
                    >
                      <span className="truncate max-w-xs">
                        {result.originalUrl}
                      </span>
                      <ExternalLink className="h-3 w-3 flex-shrink-0" />
                    </a>
                  </div>

                  {result.customAlias && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-500">
                        Custom Alias:
                      </span>
                      <span className="text-sm font-medium">
                        {result.customAlias}
                      </span>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-4 border-t flex justify-between items-center">
                  <a
                    href={result.shortUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-blue-600 hover:underline flex items-center gap-1"
                  >
                    Visit short URL
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <button
                    onClick={() => setResult(null)}
                    className="text-sm text-gray-500 hover:text-gray-700"
                  >
                    Create another
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Features */}
          <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Fast & Reliable
              </h3>
              <p className="text-gray-600">
                Lightning-fast URL shortening with 99.9% uptime
              </p>
            </div>

            <div className="text-center">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Custom Aliases
              </h3>
              <p className="text-gray-600">
                Create memorable custom aliases for your links
              </p>
            </div>

            <div className="text-center">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Analytics
              </h3>
              <p className="text-gray-600">
                Track clicks and monitor your link performance
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
