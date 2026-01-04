import {
  boolean,
  index,
  integer,
  pgTable,
  text,
  timestamp
} from 'drizzle-orm/pg-core'

export const shortUrls = pgTable(
  'short_urls',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    shortCode: text('short_code').notNull().unique(),
    originalUrl: text('original_url').notNull(),
    customAlias: text('custom_alias').unique(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
    clickCount: integer('click_count').default(0).notNull(),
    isActive: boolean('is_active').default(true).notNull(),
  },
  (table) => ({
    // Indexes for performance
    createdAtIndex: index('idx_created_at').on(table.createdAt),
    clickCountIndex: index('idx_click_count').on(table.clickCount),
    activeIndex: index('idx_is_active').on(table.isActive),
    
    // Composite indexes for common queries
    shortCodeActiveIndex: index('idx_short_code_active').on(table.shortCode, table.isActive),
    customAliasActiveIndex: index('idx_custom_alias_active').on(table.customAlias, table.isActive),
  })
)

// TypeScript types inferred from schema
export type ShortURL = typeof shortUrls.$inferSelect
export type NewShortURL = typeof shortUrls.$inferInsert
