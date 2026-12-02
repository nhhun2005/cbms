CREATE TABLE invoice_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL UNIQUE,
    requested_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_invoice_requests_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE RESTRICT
);
