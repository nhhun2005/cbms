ALTER TABLE users ADD COLUMN session_version BIGINT NOT NULL DEFAULT 0;

CREATE TABLE staff_invitations (
    phone VARCHAR(10) PRIMARY KEY,
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    name VARCHAR(50) NOT NULL,
    role_ids TEXT NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL
);

ALTER TABLE staff_invitations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE staff_invitations FROM PUBLIC;

-- Hosted Postgres can grant its Data API roles access to newly created public tables.
DO $$
DECLARE
    api_role TEXT;
BEGIN
    FOREACH api_role IN ARRAY ARRAY['anon', 'authenticated', 'service_role'] LOOP
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = api_role) THEN
            EXECUTE format('REVOKE ALL ON TABLE staff_invitations FROM %I', api_role);
        END IF;
    END LOOP;
END
$$;

ALTER TABLE stock_movements ADD COLUMN reason VARCHAR(255);
ALTER TABLE stock_movements ADD COLUMN corrected_by UUID;
ALTER TABLE stock_movements ADD COLUMN voided_at TIMESTAMP WITH TIME ZONE;

CREATE UNIQUE INDEX uq_suppliers_name ON suppliers(name);
