-- ConnectFlow Database Schema
-- This file contains the complete database schema for the ConnectFlow application

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table
CREATE TABLE users (
    user_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    farcaster_profile_id VARCHAR(255) UNIQUE NOT NULL,
    wallet_address VARCHAR(255),
    display_name VARCHAR(255) NOT NULL,
    username VARCHAR(255),
    bio TEXT,
    avatar TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_active_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Indexes
    CONSTRAINT users_farcaster_profile_id_key UNIQUE (farcaster_profile_id)
);

-- Contacts table
CREATE TABLE contacts (
    contact_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    farcaster_user_id VARCHAR(255),
    display_name VARCHAR(255) NOT NULL,
    priority_score INTEGER DEFAULT 50 CHECK (priority_score >= 0 AND priority_score <= 100),
    tags TEXT[] DEFAULT '{}',
    avatar TEXT,
    bio TEXT,
    relationship_type VARCHAR(50) DEFAULT 'other' CHECK (relationship_type IN ('close_friend', 'colleague', 'acquaintance', 'other')),
    last_interaction TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Indexes
    CONSTRAINT contacts_user_farcaster_unique UNIQUE (user_id, farcaster_user_id)
);

-- Contact groups table
CREATE TABLE contact_groups (
    group_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    contact_ids UUID[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT contact_groups_user_name_unique UNIQUE (user_id, name)
);

-- Payment transactions table
CREATE TABLE payment_transactions (
    transaction_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    transaction_type VARCHAR(50) NOT NULL CHECK (transaction_type IN ('group_creation', 'ai_prioritization')),
    amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
    currency VARCHAR(10) DEFAULT 'USD',
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
    payment_method VARCHAR(50),
    transaction_hash VARCHAR(255),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_users_farcaster_profile_id ON users(farcaster_profile_id);
CREATE INDEX idx_users_last_active_at ON users(last_active_at);

CREATE INDEX idx_contacts_user_id ON contacts(user_id);
CREATE INDEX idx_contacts_priority_score ON contacts(priority_score DESC);
CREATE INDEX idx_contacts_relationship_type ON contacts(relationship_type);
CREATE INDEX idx_contacts_created_at ON contacts(created_at DESC);
CREATE INDEX idx_contacts_updated_at ON contacts(updated_at DESC);
CREATE INDEX idx_contacts_tags ON contacts USING GIN(tags);

CREATE INDEX idx_contact_groups_user_id ON contact_groups(user_id);
CREATE INDEX idx_contact_groups_created_at ON contact_groups(created_at DESC);

CREATE INDEX idx_payment_transactions_user_id ON payment_transactions(user_id);
CREATE INDEX idx_payment_transactions_status ON payment_transactions(status);
CREATE INDEX idx_payment_transactions_created_at ON payment_transactions(created_at DESC);

-- Functions and triggers for updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at triggers
CREATE TRIGGER update_contacts_updated_at 
    BEFORE UPDATE ON contacts 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_contact_groups_updated_at 
    BEFORE UPDATE ON contact_groups 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Row Level Security (RLS) policies
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_transactions ENABLE ROW LEVEL SECURITY;

-- Users can only access their own data
CREATE POLICY "Users can view own profile" ON users
    FOR SELECT USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can update own profile" ON users
    FOR UPDATE USING (auth.uid()::text = user_id::text);

-- Contacts policies
CREATE POLICY "Users can view own contacts" ON contacts
    FOR SELECT USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can insert own contacts" ON contacts
    FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);

CREATE POLICY "Users can update own contacts" ON contacts
    FOR UPDATE USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can delete own contacts" ON contacts
    FOR DELETE USING (auth.uid()::text = user_id::text);

-- Contact groups policies
CREATE POLICY "Users can view own groups" ON contact_groups
    FOR SELECT USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can insert own groups" ON contact_groups
    FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);

CREATE POLICY "Users can update own groups" ON contact_groups
    FOR UPDATE USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can delete own groups" ON contact_groups
    FOR DELETE USING (auth.uid()::text = user_id::text);

-- Payment transactions policies
CREATE POLICY "Users can view own transactions" ON payment_transactions
    FOR SELECT USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can insert own transactions" ON payment_transactions
    FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);

-- Functions for common operations
CREATE OR REPLACE FUNCTION get_user_contact_stats(p_user_id UUID)
RETURNS TABLE (
    total_contacts INTEGER,
    high_priority_contacts INTEGER,
    medium_priority_contacts INTEGER,
    low_priority_contacts INTEGER,
    avg_priority_score NUMERIC
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COUNT(*)::INTEGER as total_contacts,
        COUNT(CASE WHEN priority_score >= 80 THEN 1 END)::INTEGER as high_priority_contacts,
        COUNT(CASE WHEN priority_score >= 50 AND priority_score < 80 THEN 1 END)::INTEGER as medium_priority_contacts,
        COUNT(CASE WHEN priority_score < 50 THEN 1 END)::INTEGER as low_priority_contacts,
        ROUND(AVG(priority_score), 2) as avg_priority_score
    FROM contacts 
    WHERE user_id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to search contacts with full-text search
CREATE OR REPLACE FUNCTION search_contacts(
    p_user_id UUID,
    p_search_term TEXT,
    p_limit INTEGER DEFAULT 50
)
RETURNS TABLE (
    contact_id UUID,
    display_name VARCHAR(255),
    priority_score INTEGER,
    tags TEXT[],
    relationship_type VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        c.contact_id,
        c.display_name,
        c.priority_score,
        c.tags,
        c.relationship_type,
        c.created_at
    FROM contacts c
    WHERE c.user_id = p_user_id
    AND (
        c.display_name ILIKE '%' || p_search_term || '%'
        OR c.bio ILIKE '%' || p_search_term || '%'
        OR p_search_term = ANY(c.tags)
    )
    ORDER BY c.priority_score DESC, c.display_name ASC
    LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Sample data for development (optional)
-- Uncomment the following lines to insert sample data

/*
-- Insert sample user
INSERT INTO users (farcaster_profile_id, display_name, username, bio) 
VALUES ('12345', 'John Doe', 'johndoe', 'Building the future of social networking');

-- Insert sample contacts
INSERT INTO contacts (user_id, farcaster_user_id, display_name, priority_score, tags, relationship_type, bio)
SELECT 
    u.user_id,
    '67890',
    'Alice Smith',
    85,
    ARRAY['tech', 'founder'],
    'colleague',
    'CEO at TechCorp'
FROM users u WHERE u.farcaster_profile_id = '12345';

INSERT INTO contacts (user_id, farcaster_user_id, display_name, priority_score, tags, relationship_type, bio)
SELECT 
    u.user_id,
    '54321',
    'Bob Johnson',
    70,
    ARRAY['design', 'creative'],
    'acquaintance',
    'Product Designer'
FROM users u WHERE u.farcaster_profile_id = '12345';

-- Insert sample group
INSERT INTO contact_groups (user_id, name, description, contact_ids)
SELECT 
    u.user_id,
    'Work Colleagues',
    'People I work with regularly',
    ARRAY[c.contact_id]
FROM users u, contacts c 
WHERE u.farcaster_profile_id = '12345' 
AND c.user_id = u.user_id 
AND c.display_name = 'Alice Smith';
*/
