CREATE TABLE IF NOT EXISTS shipsite_contact_messages (id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL DEFAULT '', email TEXT NOT NULL, message TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_contact_messages_created_at ON shipsite_contact_messages(created_at DESC);
