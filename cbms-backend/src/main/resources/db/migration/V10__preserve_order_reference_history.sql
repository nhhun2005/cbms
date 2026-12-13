ALTER TABLE orders DROP CONSTRAINT fk_orders_customer_address;
ALTER TABLE orders ADD CONSTRAINT fk_orders_customer_address
    FOREIGN KEY (customer_address_id) REFERENCES customer_addresses(id) ON DELETE RESTRICT;

ALTER TABLE order_assignments DROP CONSTRAINT fk_order_assignments_user;
ALTER TABLE order_assignments ADD CONSTRAINT fk_order_assignments_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT;
