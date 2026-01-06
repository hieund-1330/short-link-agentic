-- Create the database if it doesn't exist
-- This is handled by POSTGRES_DB environment variable
CREATE DATABASE IF NOT EXISTS shortlink;
-- Create extensions if needed
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Grant permissions
GRANT ALL PRIVILEGES ON DATABASE shortlink TO postgres;
