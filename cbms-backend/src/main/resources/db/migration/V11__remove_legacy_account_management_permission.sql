-- Account management now uses READ/WRITE_EMPLOYEES and READ/WRITE_ACCESS_CONTROL.
-- The role_permissions foreign key removes links to this legacy permission.
DELETE FROM public.permissions
WHERE name = 'Quyền quản lý tài khoản';
