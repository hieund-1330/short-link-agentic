'use client'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { analytics } from '@/lib/analytics'
import { Check, Link as LinkIcon, Loader2, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'

interface UrlFormProps {
  onSubmit: (data: { originalUrl: string; customAlias?: string }) => Promise<void>
  isLoading?: boolean
}

export function UrlForm({ onSubmit, isLoading = false }: UrlFormProps) {
  const [originalUrl, setOriginalUrl] = useState('')
  const [customAlias, setCustomAlias] = useState('')
  const [error, setError] = useState('')
  const [aliasChecking, setAliasChecking] = useState(false)
  const [aliasAvailable, setAliasAvailable] = useState<boolean | null>(null)

  // Debounced function to check alias availability
  const checkAliasAvailability = useCallback(async (alias: string) => {
    if (!alias || alias.length < 3) {
      setAliasAvailable(null)
      return
    }

    if (!/^[a-zA-Z0-9_-]{3,20}$/.test(alias)) {
      setAliasAvailable(false)
      return
    }

    setAliasChecking(true)
    try {
      const response = await fetch(`/api/urls/${alias}/exists`)
      if (response.ok) {
        const data = await response.json()
        setAliasAvailable(data.available)
        // Track alias check
        analytics.trackAliasCheck(alias, data.available)
      } else {
        setAliasAvailable(null)
      }
    } catch {
      setAliasAvailable(null)
    } finally {
      setAliasChecking(false)
    }
  }, [])

  // Effect to check alias availability with debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      checkAliasAvailability(customAlias)
    }, 500)

    return () => clearTimeout(timer)
  }, [customAlias, checkAliasAvailability])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    // Basic validation
    if (!originalUrl.trim()) {
      setError('Please enter a URL')
      return
    }

    // Simple URL validation
    try {
      new URL(originalUrl)
    } catch {
      setError('Please enter a valid URL (e.g., https://example.com)')
      return
    }

    // Custom alias validation
    if (customAlias) {
      if (!/^[a-zA-Z0-9_-]{3,20}$/.test(customAlias)) {
        setError('Custom alias must be 3-20 characters, alphanumeric, hyphen, or underscore')
        return
      }
      if (aliasAvailable === false) {
        setError('This custom alias is already taken')
        return
      }
    }

    try {
      await onSubmit({
        originalUrl: originalUrl.trim(),
        customAlias: customAlias.trim() ? customAlias.trim() : undefined,
      })
      
      // Reset form on success
      setOriginalUrl('')
      setCustomAlias('')
      setAliasAvailable(null)
    } catch (err: any) {
      setError(err.message || 'Failed to create short URL')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="url" className="text-sm font-medium text-gray-700">
          Enter your long URL
        </Label>
        <div className="relative">
          <LinkIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
          <Input
            id="url"
            type="url"
            placeholder="https://example.com/very/long/url"
            value={originalUrl}
            onChange={(e) => setOriginalUrl(e.target.value)}
            className="pl-10"
            disabled={isLoading}
            required
            aria-describedby="url-description"
            aria-invalid={!!error && error.includes('URL')}
          />
        </div>
        <p id="url-description" className="text-xs text-gray-500">
          Enter a valid URL including http:// or https://
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="alias" className="text-sm font-medium text-gray-700">
          Custom alias (optional)
        </Label>
        <div className="relative">
          <Input
            id="alias"
            type="text"
            placeholder="my-custom-link"
            value={customAlias}
            onChange={(e) => setCustomAlias(e.target.value)}
            disabled={isLoading}
            pattern="^[a-zA-Z0-9_-]{3,20}$"
            title="3-20 characters, alphanumeric, hyphen, or underscore"
            className={customAlias && aliasAvailable === false ? 'pr-10 border-red-300 focus:border-red-500' : 
                     customAlias && aliasAvailable === true ? 'pr-10 border-green-300 focus:border-green-500' : ''}
            aria-describedby="alias-description alias-status"
            aria-invalid={!!error && error.includes('alias')}
          />
          {customAlias && !aliasChecking && aliasAvailable !== null && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2" aria-hidden="true">
              {aliasAvailable ? (
                <Check className="h-4 w-4 text-green-600" />
              ) : (
                <X className="h-4 w-4 text-red-600" />
              )}
            </div>
          )}
          {customAlias && aliasChecking && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2" aria-hidden="true">
              <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
            </div>
          )}
        </div>
        <p id="alias-description" className="text-xs text-gray-500">
          Leave empty for random short code
        </p>
        <div id="alias-status" aria-live="polite" aria-atomic="true">
          {customAlias && aliasAvailable === false && (
            <p className="text-xs text-red-600" role="alert">
              This alias is already taken
            </p>
          )}
          {customAlias && aliasAvailable === true && (
            <p className="text-xs text-green-600">
              This alias is available!
            </p>
          )}
        </div>
      </div>

      {error && (
        <div 
          className="rounded-md bg-red-50 p-3" 
          role="alert"
          tabIndex={-1}
          ref={(el) => {
            if (el && error) {
              el.focus()
            }
          }}
        >
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}

      <Button type="submit" className="w-full" disabled={isLoading || (customAlias.length > 0 && aliasAvailable === false)}>
        {isLoading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Creating...
          </>
        ) : (
          'Create Short URL'
        )}
      </Button>
    </form>
  )
}
