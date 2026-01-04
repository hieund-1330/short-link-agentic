import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from '../drizzle/schema'

// Connection for queries
const connectionString = process.env.DATABASE_URL
if (!connectionString) {
  throw new Error('DATABASE_URL is not set')
}

// Client for connection pooling
const client = postgres(connectionString, {
  prepare: false,
  max: 20, // Maximum number of connections
  idle_timeout: 20, // Idle timeout
  connect_timeout: 10, // Connect timeout
})

export const db = drizzle(client, { schema })

// Export for migrations
export { client }
