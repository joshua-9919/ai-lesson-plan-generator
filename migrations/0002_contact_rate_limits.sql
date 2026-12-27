CREATE TABLE IF NOT EXISTS shipsite_contact_rate_limits (bucket_key TEXT PRIMARY KEY NOT NULL, request_count INTEGER NOT NULL DEFAULT 0 CHECK(request_count >= 0), expires_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS idx_contact_rate_limits_expiry ON shipsite_contact_rate_limits(expires_at);
