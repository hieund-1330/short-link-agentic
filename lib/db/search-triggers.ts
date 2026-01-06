import { sql } from 'drizzle-orm'

// SQL functions for full-text search setup
export const searchTriggerFunctions = {
  // Function to update search vector
  updateSearchVector: sql`
    CREATE OR REPLACE FUNCTION update_search_vector()
    RETURNS trigger AS $$
    BEGIN
      NEW.search_vector := 
        setweight(to_tsvector('english', COALESCE(NEW.short_code, '')), 'A') ||
        setweight(to_tsvector('english', COALESCE(NEW.original_url, '')), 'B') ||
        setweight(to_tsvector('english', COALESCE(NEW.title, '')), 'C') ||
        setweight(to_tsvector('english', COALESCE(NEW.description, '')), 'D');
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
  `,

  // Trigger to automatically update search vector
  createSearchTrigger: sql`
    DROP TRIGGER IF EXISTS update_short_urls_search_vector ON short_urls;
    CREATE TRIGGER update_short_urls_search_vector
      BEFORE INSERT OR UPDATE ON short_urls
      FOR EACH ROW EXECUTE FUNCTION update_search_vector();
  `,

  // Enable pg_trgm extension for fuzzy search
  enableTrgmExtension: sql`
    CREATE EXTENSION IF NOT EXISTS pg_trgm;
  `,

  // Enable unaccent extension for better search
  enableUnaccentExtension: sql`
    CREATE EXTENSION IF NOT EXISTS unaccent;
  `,

  // Function to update existing records
  updateExistingRecords: sql`
    UPDATE short_urls 
    SET search_vector = 
      setweight(to_tsvector('english', short_code), 'A') ||
      setweight(to_tsvector('english', original_url), 'B') ||
      setweight(to_tsvector('english', COALESCE(title, '')), 'C') ||
      setweight(to_tsvector('english', COALESCE(description, '')), 'D')
    WHERE search_vector IS NULL;
  `,
}

// Migration SQL to set up search infrastructure
export const searchSetupSQL = `
-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

-- Create search vector update function
CREATE OR REPLACE FUNCTION update_search_vector()
RETURNS trigger AS $$
BEGIN
  NEW.search_vector := 
    setweight(to_tsvector('english', COALESCE(NEW.short_code, '')), 'A') ||
    setweight(to_tsvector('english', COALESCE(NEW.original_url, '')), 'B') ||
    setweight(to_tsvector('english', COALESCE(NEW.title, '')), 'C') ||
    setweight(to_tsvector('english', COALESCE(NEW.description, '')), 'D');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for automatic updates
DROP TRIGGER IF EXISTS update_short_urls_search_vector ON short_urls;
CREATE TRIGGER update_short_urls_search_vector
  BEFORE INSERT OR UPDATE ON short_urls
  FOR EACH ROW EXECUTE FUNCTION update_search_vector();

-- Update existing records
UPDATE short_urls 
SET search_vector = 
  setweight(to_tsvector('english', short_code), 'A') ||
  setweight(to_tsvector('english', original_url), 'B') ||
  setweight(to_tsvector('english', COALESCE(title, '')), 'C') ||
  setweight(to_tsvector('english', COALESCE(description, '')), 'D')
WHERE search_vector IS NULL;

-- Create indexes for search performance
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_short_urls_search 
ON short_urls USING GIN(search_vector);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_short_urls_trgm 
ON short_urls USING GIN((short_code || ' ' || original_url || ' ' || COALESCE(title, '')) gin_trgm_ops);
`

// Helper function to search links
export const searchQuery = (query: string, limit: number = 20, offset: number = 0) => sql`
  SELECT 
    id,
    short_code,
    original_url,
    title,
    description,
    created_at,
    total_clicks,
    last_clicked_at,
    is_active,
    ts_rank(search_vector, plainto_tsquery('english', ${query})) as relevance_score
  FROM short_urls
  WHERE 
    deleted_at IS NULL
    AND search_vector @@ plainto_tsquery('english', ${query})
  ORDER BY 
    relevance_score DESC,
    created_at DESC
  LIMIT ${limit}
  OFFSET ${offset}
`
