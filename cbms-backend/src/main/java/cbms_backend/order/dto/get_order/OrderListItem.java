package cbms_backend.order.dto.get_order;

import cbms_backend.order.entity.OrderStatus;

import java.time.Instant;
import java.util.UUID;

public record OrderListItem(UUID id, String customerName, String customerPhone, OrderStatus status, Instant createdAt) {}
