package cbms_backend.customerportal.dto;

import cbms_backend.order.entity.OrderStatus;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record CustomerOrderResponse(
        UUID id,
        OrderStatus status,
        Instant createdAt,
        List<CustomerCurtainResponse> curtains,
        PriceStatus priceStatus,
        CustomerOrderPriceResponse price
) {
    @JsonProperty("priceStatusLabel")
    public String priceStatusLabel() {
        return priceStatus == PriceStatus.ISSUED ? "Đã tính" : "Chưa được tính";
    }
}
