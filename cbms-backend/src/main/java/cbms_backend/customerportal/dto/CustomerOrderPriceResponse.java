package cbms_backend.customerportal.dto;

import java.time.Instant;
import java.util.UUID;

public record CustomerOrderPriceResponse(
        UUID id,
        Double subtotal,
        Double taxRate,
        Double discount,
        Double total,
        Instant issuedAt
) {}
