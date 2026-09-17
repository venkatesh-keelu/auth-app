-- PostgreSQL Database Schema for User Authentication Web Application
-- Compatible with Supabase and Standard PostgreSQL instances

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Optional index for faster email lookups
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
