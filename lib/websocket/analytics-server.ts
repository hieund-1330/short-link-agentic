import { invalidateAnalyticsCache } from '@/lib/analytics/cache'
import { aggregationService } from '@/lib/services/aggregation-service'
import { Server as HTTPServer } from 'http'
import { Server as SocketIOServer } from 'socket.io'

interface AnalyticsUpdateEvent {
  shortCode: string
  type: 'click' | 'batch'
  data: {
    totalClicks: number
    lastClickTime: string
    deviceType?: string
    country?: string
  }
  timestamp: string
}

interface SocketAuth {
  shortCode: string
  timestamp: number
}

export class AnalyticsWebSocketServer {
  private io: SocketIOServer | null = null
  private activeRooms = new Map<string, Set<string>>() // shortCode -> Set of socket IDs
  private roomStats = new Map<string, { lastUpdate: Date; subscriberCount: number }>()

  constructor(server?: HTTPServer) {
    if (server) {
      this.initialize(server)
    }
  }

  initialize(server: HTTPServer): void {
    this.io = new SocketIOServer(server, {
      cors: {
        origin: process.env.CORS_ORIGINS?.split(',') || ['http://localhost:3000'],
        methods: ['GET', 'POST']
      },
      transports: ['websocket', 'polling']
    })

    this.setupEventHandlers()
    console.log('Analytics WebSocket server initialized')
  }

  private setupEventHandlers(): void {
    if (!this.io) return

    // Connection handling
    this.io.on('connection', (socket) => {
      console.log(`Client connected: ${socket.id}`)

      // Join analytics room for specific short code
      socket.on('join-analytics', async (data: SocketAuth) => {
        try {
          const { shortCode } = data
          
          // Validate short code format
          if (!/^[a-zA-Z0-9]{3,10}$/.test(shortCode)) {
            socket.emit('error', { message: 'Invalid short code format' })
            return
          }

          // Join room for this short code
          const roomName = `analytics:${shortCode}`
          await socket.join(roomName)

          // Track active rooms
          if (!this.activeRooms.has(shortCode)) {
            this.activeRooms.set(shortCode, new Set())
          }
          this.activeRooms.get(shortCode)!.add(socket.id)

          // Update room stats
          this.roomStats.set(shortCode, {
            lastUpdate: new Date(),
            subscriberCount: this.activeRooms.get(shortCode)!.size
          })

          // Send current data to client
          const currentData = await this.getCurrentAnalyticsData(shortCode)
          socket.emit('analytics-data', currentData)

          // Confirm room join
          socket.emit('joined-analytics', { shortCode })
          
          console.log(`Client ${socket.id} joined analytics for ${shortCode}`)
        } catch (error) {
          console.error('Error joining analytics room:', error)
          socket.emit('error', { message: 'Failed to join analytics room' })
        }
      })

      // Leave analytics room
      socket.on('leave-analytics', (data: SocketAuth) => {
        const { shortCode } = data
        const roomName = `analytics:${shortCode}`
        socket.leave(roomName)

        // Update tracking
        if (this.activeRooms.has(shortCode)) {
          this.activeRooms.get(shortCode)!.delete(socket.id)
          if (this.activeRooms.get(shortCode)!.size === 0) {
            this.activeRooms.delete(shortCode)
            this.roomStats.delete(shortCode)
          } else {
            this.roomStats.set(shortCode, {
              lastUpdate: new Date(),
              subscriberCount: this.activeRooms.get(shortCode)!.size
            })
          }
        }

        socket.emit('left-analytics', { shortCode })
        console.log(`Client ${socket.id} left analytics for ${shortCode}`)
      })

      // Request current data
      socket.on('get-current-data', async (data: SocketAuth) => {
        try {
          const { shortCode } = data
          const currentData = await this.getCurrentAnalyticsData(shortCode)
          socket.emit('analytics-data', currentData)
        } catch (error) {
          console.error('Error getting current data:', error)
          socket.emit('error', { message: 'Failed to get current data' })
        }
      })

      // Handle disconnection
      socket.on('disconnect', () => {
        console.log(`Client disconnected: ${socket.id}`)
        
        // Clean up from all rooms
        this.activeRooms.forEach((sockets, shortCode) => {
          if (sockets.has(socket.id)) {
            sockets.delete(socket.id)
            if (sockets.size === 0) {
              this.activeRooms.delete(shortCode)
              this.roomStats.delete(shortCode)
            } else {
              this.roomStats.set(shortCode, {
                lastUpdate: new Date(),
                subscriberCount: sockets.size
              })
            }
          }
        })
      })

      // Error handling
      socket.on('error', (error) => {
        console.error(`Socket error for ${socket.id}:`, error)
      })
    })
  }

  // Broadcast analytics update to all subscribers of a short code
  async broadcastAnalyticsUpdate(event: AnalyticsUpdateEvent): Promise<void> {
    if (!this.io) return

    const roomName = `analytics:${event.shortCode}`
    const subscribers = this.activeRooms.get(event.shortCode)?.size || 0

    if (subscribers > 0) {
      this.io.to(roomName).emit('analytics-update', event)
      console.log(`Broadcasted update to ${subscribers} subscribers for ${event.shortCode}`)
    }
  }

  // Notify clients of new click
  async notifyNewClick(
    shortCode: string, 
    clickData: {
      deviceType?: string
      country?: string
      timestamp: Date
    }
  ): Promise<void> {
    // Update redirect stats immediately
    await aggregationService.updateRedirectStats(shortCode)
    
    // Invalidate cache for this short code
    await invalidateAnalyticsCache(shortCode)

    // Get updated total clicks
    const currentData = await this.getCurrentAnalyticsData(shortCode)
    
    const event: AnalyticsUpdateEvent = {
      shortCode,
      type: 'click',
      data: {
        totalClicks: currentData.totalClicks,
        lastClickTime: clickData.timestamp.toISOString(),
        deviceType: clickData.deviceType,
        country: clickData.country
      },
      timestamp: new Date().toISOString()
    }

    await this.broadcastAnalyticsUpdate(event)
  }

  // Notify of batch updates (aggregation jobs)
  async notifyBatchUpdate(
    shortCode: string, 
    updateType: 'hourly' | 'daily'
  ): Promise<void> {
    const currentData = await this.getCurrentAnalyticsData(shortCode)
    
    const event: AnalyticsUpdateEvent = {
      shortCode,
      type: 'batch',
      data: {
        totalClicks: currentData.totalClicks,
        lastClickTime: new Date().toISOString()
      },
      timestamp: new Date().toISOString()
    }

    await this.broadcastAnalyticsUpdate(event)
  }

  // Get current analytics data for a short code
  private async getCurrentAnalyticsData(shortCode: string): Promise<{
    totalClicks: number
    uniqueClicks: number
    todayClicks: number
    lastUpdated: string
  }> {
    try {
      const { getAnalyticsData } = await import('@/lib/analytics/queries')
      const data = await getAnalyticsData(shortCode)
      
      return {
        totalClicks: data.totalClicks,
        uniqueClicks: data.uniqueClicks,
        todayClicks: data.todayClicks,
        lastUpdated: new Date().toISOString()
      }
    } catch (error) {
      console.error('Error getting current analytics data:', error)
      return {
        totalClicks: 0,
        uniqueClicks: 0,
        todayClicks: 0,
        lastUpdated: new Date().toISOString()
      }
    }
  }

  // Get server statistics
  getServerStats(): {
    connectedClients: number
    activeRooms: number
    roomDetails: Array<{ shortCode: string; subscribers: number; lastUpdate: string }>
  } {
    const connectedClients = this.io ? this.io.sockets.sockets.size : 0
    const activeRooms = this.activeRooms.size
    
    const roomDetails = Array.from(this.roomStats.entries()).map(([shortCode, stats]) => ({
      shortCode,
      subscribers: stats.subscriberCount,
      lastUpdate: stats.lastUpdate.toISOString()
    }))

    return {
      connectedClients,
      activeRooms,
      roomDetails
    }
  }

  // Health check
  healthCheck(): {
    status: 'healthy' | 'unhealthy'
    uptime: number
    connectedClients: number
    activeRooms: number
  } {
    const isHealthy = this.io !== null
    
    return {
      status: isHealthy ? 'healthy' : 'unhealthy',
      uptime: process.uptime(),
      connectedClients: this.io ? this.io.sockets.sockets.size : 0,
      activeRooms: this.activeRooms.size
    }
  }

  // Graceful shutdown
  shutdown(): void {
    if (this.io) {
      this.io.close()
      this.io = null
      console.log('Analytics WebSocket server shut down')
    }
  }
}

// Singleton instance
let analyticsWebSocketServer: AnalyticsWebSocketServer | null = null

export function initializeAnalyticsWebSocket(server: HTTPServer): AnalyticsWebSocketServer {
  if (!analyticsWebSocketServer) {
    analyticsWebSocketServer = new AnalyticsWebSocketServer(server)
  }
  return analyticsWebSocketServer
}

export function getAnalyticsWebSocketServer(): AnalyticsWebSocketServer | null {
  return analyticsWebSocketServer
}

// Background job to notify of batch updates
export async function notifyBatchUpdatesToClients(): Promise<void> {
  const server = getAnalyticsWebSocketServer()
  if (!server) return

  try {
    // Get all active short codes with recent activity
    const { db } = await import('@/lib/db')
    const { redirectStats } = await import('@/drizzle/schema')
    const { subHours } = await import('date-fns')
    const { sql } = await import('drizzle-orm')

    const recentActivity = await db.select({
      shortCode: redirectStats.shortCode
    })
    .from(redirectStats)
    .where(sql`${redirectStats.lastClickedAt} >= ${subHours(new Date(), 24)}`)

    for (const { shortCode } of recentActivity) {
      await server.notifyBatchUpdate(shortCode, 'hourly')
    }
  } catch (error) {
    console.error('Error notifying batch updates:', error)
  }
}
