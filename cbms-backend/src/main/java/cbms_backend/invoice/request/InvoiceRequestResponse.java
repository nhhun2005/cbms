package cbms_backend.invoice.request;

import java.time.Instant;
import java.util.UUID;

public record InvoiceRequestResponse(
        UUID id, UUID orderId, Instant requestedAt, Status status, UUID invoiceId
) {
    public enum Status { NOT_REQUESTED, PENDING, ISSUED }
}
