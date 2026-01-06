
export interface RequestMetadata {
  ipAddress: string
  userAgent: string
  referer: string | null
  country?: string
  city?: string
  deviceType: 'mobile' | 'desktop' | 'tablet' | 'bot'
  browser?: string
  os?: string
}

export class MetadataExtractor {
  /**
   * Extract metadata from request headers
   */
  static extractMetadata(
    ipAddress: string,
    userAgent: string,
    referer: string | null
  ): RequestMetadata {
    const deviceInfo = this.parseUserAgent(userAgent)
    
    return {
      ipAddress,
      userAgent,
      referer,
      deviceType: deviceInfo.type,
      browser: deviceInfo.browser,
      os: deviceInfo.os,
    }
  }
  
  /**
   * Parse user agent string to extract device info
   */
  static parseUserAgent(userAgent: string): {
    type: 'mobile' | 'desktop' | 'tablet' | 'bot'
    browser?: string
    os?: string
  } {
    const ua = userAgent.toLowerCase()
    
    // Detect bots
    if (this.isBot(ua)) {
      return { type: 'bot', browser: 'Bot', os: 'Unknown' }
    }
    
    // Detect mobile
    if (this.isMobile(ua)) {
      const browser = this.extractBrowser(ua)
      const os = this.extractOS(ua)
      return { type: 'mobile', browser, os }
    }
    
    // Detect tablet
    if (this.isTablet(ua)) {
      const browser = this.extractBrowser(ua)
      const os = this.extractOS(ua)
      return { type: 'tablet', browser, os }
    }
    
    // Default to desktop
    const browser = this.extractBrowser(ua)
    const os = this.extractOS(ua)
    return { type: 'desktop', browser, os }
  }
  
  /**
   * Check if user agent is a bot
   */
  private static isBot(ua: string): boolean {
    const botPatterns = [
      'googlebot', 'bingbot', 'slurp', 'duckduckbot', 'baiduspider',
      'yandexbot', 'facebookexternalhit', 'twitterbot', 'rogerbot',
      'linkedinbot', 'embedly', 'quora link preview', 'showyoubot',
      'outbrain', 'pinterest', 'slackbot', 'vkshare', 'whatsapp',
      'telegrambot', 'applebot', 'screaming frog', 'semrushbot',
      'ahrefsbot', 'mj12bot', 'dotbot', 'crawler', 'spider'
    ]
    
    return botPatterns.some(pattern => ua.includes(pattern))
  }
  
  /**
   * Check if user agent is mobile
   */
  private static isMobile(ua: string): boolean {
    const mobilePatterns = [
      'mobile', 'android', 'iphone', 'ipod', 'blackberry', 
      'windows phone', 'opera mini', 'iemobile'
    ]
    
    return mobilePatterns.some(pattern => ua.includes(pattern))
  }
  
  /**
   * Check if user agent is tablet
   */
  private static isTablet(ua: string): boolean {
    const tabletPatterns = [
      'ipad', 'tablet', 'kindle', 'silk', 'playbook'
    ]
    
    return tabletPatterns.some(pattern => ua.includes(pattern))
  }
  
  /**
   * Extract browser name from user agent
   */
  private static extractBrowser(ua: string): string {
    if (ua.includes('chrome/') && !ua.includes('edg/')) return 'Chrome'
    if (ua.includes('edg/')) return 'Edge'
    if (ua.includes('firefox/')) return 'Firefox'
    if (ua.includes('safari/') && !ua.includes('chrome')) return 'Safari'
    if (ua.includes('opera/') || ua.includes('opr/')) return 'Opera'
    if (ua.includes('msie') || ua.includes('trident/')) return 'Internet Explorer'
    
    return 'Unknown'
  }
  
  /**
   * Extract OS name from user agent
   */
  private static extractOS(ua: string): string {
    if (ua.includes('windows')) return 'Windows'
    if (ua.includes('mac os')) return 'macOS'
    if (ua.includes('linux')) return 'Linux'
    if (ua.includes('android')) return 'Android'
    if (ua.includes('ios') || ua.includes('iphone') || ua.includes('ipad')) return 'iOS'
    if (ua.includes('ubuntu')) return 'Ubuntu'
    
    return 'Unknown'
  }
  
  /**
   * Generate unique session ID for localhost testing
   */
  static generateSessionId(userAgent: string): string {
    // Combine user agent with timestamp for better uniqueness on localhost
    const timestamp = Date.now().toString(36)
    const uaHash = userAgent.slice(0, 50).replace(/[^a-zA-Z0-9]/g, '').toLowerCase()
    return `${uaHash}_${timestamp}`
  }

  /**
   * Extract IP address from various headers
   */
  static extractIpAddress(headers: {
    'x-forwarded-for'?: string
    'x-real-ip'?: string
    'cf-connecting-ip'?: string
    'x-client-ip'?: string
  }): string {
    // Check various headers in order of preference
    const ip = headers['x-forwarded-for']?.split(',')[0]?.trim() ||
               headers['x-real-ip'] ||
               headers['cf-connecting-ip'] ||
               headers['x-client-ip'] ||
               '127.0.0.1' // Default cho localhost development
    
    // Validate IP format
    if (ip === 'unknown' || !this.isValidIp(ip)) {
      return '127.0.0.1'
    }
    
    return ip
  }
  
  /**
   * Validate IP address format
   */
  private static isValidIp(ip: string): boolean {
    // IPv4 regex
    const ipv4Regex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/
    
    // IPv6 regex (simplified)
    const ipv6Regex = /^(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$/
    
    return ipv4Regex.test(ip) || ipv6Regex.test(ip)
  }
  
  /**
   * Check if IP is private/internal
   */
  static isPrivateIp(ip: string): boolean {
    if (ip === 'unknown') return false
    
    // IPv4 private ranges
    const privateRanges = [
      /^10\./,
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./,
      /^192\.168\./,
      /^127\./,
      /^169\.254\./,
      /^::1$/,
      /^fc00:/,
      /^fe80:/
    ]
    
    return privateRanges.some(range => range.test(ip))
  }
  
  /**
   * Anonymize IP address for privacy
   */
  static anonymizeIp(ip: string): string {
    if (ip === 'unknown') return ip
    
    // For IPv4, zero out the last octet
    if (ip.includes('.')) {
      const parts = ip.split('.')
      if (parts.length === 4) {
        parts[3] = '0'
        return parts.join('.')
      }
    }
    
    // For IPv6, zero out the last 64 bits
    if (ip.includes(':')) {
      const parts = ip.split(':')
      if (parts.length > 4) {
        return parts.slice(0, 4).join(':') + '::'
      }
    }
    
    return ip
  }
}

// Export singleton instance
export const metadataExtractor = MetadataExtractor
