WITH definitions(name, aliases, rights) AS (
    VALUES
        ('Chủ tiệm', ARRAY['chủ_tiệm', 'chủ_cửa_hàng', 'chu_tiem', 'chu_cua_hang', 'owner', 'shop_owner'],
            ARRAY['READ_CUSTOMERS', 'WRITE_CUSTOMERS', 'READ_ORDERS', 'WRITE_ORDERS',
                  'READ_INVENTORY', 'WRITE_INVENTORY', 'READ_SUPPLIERS', 'WRITE_SUPPLIERS',
                  'READ_INVOICES', 'WRITE_INVOICES', 'READ_EMPLOYEES', 'WRITE_EMPLOYEES',
                  'READ_ACCESS_CONTROL', 'WRITE_ACCESS_CONTROL', 'READ_STATISTICS']),
        ('Lễ tân', ARRAY['lễ_tân', 'le_tan', 'receptionist'],
            ARRAY['READ_CUSTOMERS', 'WRITE_CUSTOMERS', 'READ_ORDERS', 'WRITE_ORDERS',
                  'READ_INVENTORY', 'WRITE_INVENTORY', 'READ_SUPPLIERS', 'WRITE_SUPPLIERS',
                  'READ_INVOICES', 'WRITE_INVOICES', 'READ_EMPLOYEES']),
        ('Thợ may', ARRAY['thợ_may', 'tho_may', 'sewer'],
            ARRAY['READ_ORDERS', 'WRITE_ORDERS', 'READ_INVENTORY', 'WRITE_INVENTORY']),
        ('Thợ lắp đặt', ARRAY['thợ_lắp_đặt', 'tho_lap_dat', 'installer'],
            ARRAY['READ_ORDERS', 'WRITE_ORDERS'])
),
standard_rights AS (
    SELECT DISTINCT unnest(rights) AS name FROM definitions
),
existing_roles AS (
    SELECT r.id, d.name, d.rights
    FROM roles r JOIN definitions d ON
        regexp_replace(lower(btrim(r.name)), '[[:space:]-]+', '_', 'g') = ANY(d.aliases)
),
new_roles AS (
    INSERT INTO roles(name)
    SELECT d.name FROM definitions d
    WHERE NOT EXISTS (SELECT 1 FROM existing_roles r WHERE r.name = d.name)
    RETURNING id, name
),
role_rights AS (
    SELECT id, unnest(rights) AS name FROM existing_roles
    UNION ALL
    SELECT r.id, unnest(d.rights) AS name FROM new_roles r JOIN definitions d ON d.name = r.name
),
new_permissions AS (
    INSERT INTO permissions(name)
    SELECT name FROM standard_rights
    ON CONFLICT (name) DO NOTHING
    RETURNING id, name
),
all_permissions AS (
    SELECT p.id, p.name FROM permissions p JOIN standard_rights s ON p.name = s.name
    UNION ALL
    SELECT id, name FROM new_permissions
)
INSERT INTO role_permissions(role_id, permission_id)
SELECT r.id, p.id FROM role_rights r JOIN all_permissions p ON p.name = r.name
ON CONFLICT DO NOTHING;
