package cbms_backend.order.dto.get_order;

import cbms_backend.order.entity.OrderStatus;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record OrderDashboard(List<StatusCount> stages, List<QueueOrder> ongoing, long monthly, long completed) {
    public record StatusCount(OrderStatus status, long total, long monthly) {}

    public record QueueOrder(UUID id, String customerName, OrderStatus status, Instant createdAt) {}
}
