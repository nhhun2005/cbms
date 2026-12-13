package cbms_backend.customerportal.dto;

import cbms_backend.order.entity.OrderStatus;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record CustomerOrderPage(List<Summary> content, boolean hasNext) {
    public record Summary(UUID id, OrderStatus status, Instant createdAt) {}
}
