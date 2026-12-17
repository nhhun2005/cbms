package cbms_backend.order.dto.get_order;

import java.util.List;

public record OrderListPage(List<OrderListItem> content, long totalElements, int totalPages, int number) {}
