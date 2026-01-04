// Analytics tracking foundation for future features
// This service provides a basic structure for tracking events

export interface AnalyticsEvent {
  event: string
  properties?: Record<string, any>
  timestamp?: Date
  userId?: string
  sessionId?: string
}

export interface ClickAnalytics {
  shortCode: string
  userAgent?: string
  referer?: string
  ip?: string
  country?: string
  timestamp: Date
}

class AnalyticsService {
  private isInitialized = false
  private queue: AnalyticsEvent[] = []

  // Initialize analytics (to be called from client-side)
  init() {
    if (typeof window !== 'undefined' && !this.isInitialized) {
      this.isInitialized = true
      this.processQueue()
    }
  }

  // Track an event
  track(event: string, properties?: Record<string, any>) {
    const analyticsEvent: AnalyticsEvent = {
      event,
      properties,
      timestamp: new Date(),
      sessionId: this.getSessionId(),
    }

    if (this.isInitialized) {
      this.sendEvent(analyticsEvent)
    } else {
      this.queue.push(analyticsEvent)
    }
  }

  // Track URL creation
  trackUrlCreated(shortCode: string, hasCustomAlias: boolean) {
    this.track('url_created', {
      shortCode,
      hasCustomAlias,
    })
  }

  // Track URL click (for future redirect feature)
  trackUrlClick(shortCode: string, metadata?: Partial<ClickAnalytics>) {
    this.track('url_clicked', {
      shortCode,
      ...metadata,
    })
  }

  // Track copy to clipboard
  trackCopyToClipboard(shortCode: string) {
    this.track('clipboard_copy', {
      shortCode,
    })
  }

  // Track alias availability check
  trackAliasCheck(alias: string, available: boolean) {
    this.track('alias_checked', {
      alias,
      available,
    })
  }

  // Get or create session ID
  private getSessionId(): string {
    if (typeof window === 'undefined') return ''
    
    let sessionId = sessionStorage.getItem('analytics_session_id')
    if (!sessionId) {
      sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      sessionStorage.setItem('analytics_session_id', sessionId)
    }
    return sessionId
  }

  // Process queued events
  private processQueue() {
    while (this.queue.length > 0) {
      const event = this.queue.shift()
      if (event) {
        this.sendEvent(event)
      }
    }
  }

  // Send event to analytics endpoint (placeholder for future implementation)
  private sendEvent(event: AnalyticsEvent) {
    // TODO: Implement actual analytics sending
    // This could send to Google Analytics, Mixpanel, or a custom endpoint
    console.log('Analytics Event:', event)
    
    // Example of sending to a custom endpoint:
    // fetch('/api/analytics', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify(event)
    // }).catch(err => console.error('Analytics error:', err))
  }
}

// Export singleton instance
export const analytics = new AnalyticsService()

// React hook for analytics
export function useAnalytics() {
  return {
    track: analytics.track.bind(analytics),
    trackUrlCreated: analytics.trackUrlCreated.bind(analytics),
    trackUrlClick: analytics.trackUrlClick.bind(analytics),
    trackCopyToClipboard: analytics.trackCopyToClipboard.bind(analytics),
    trackAliasCheck: analytics.trackAliasCheck.bind(analytics),
  }
}
