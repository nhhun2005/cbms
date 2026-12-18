package cbms_backend.invoice.request;

import java.time.Instant;
import java.util.UUID;

public record InvoiceQueueItem(UUID id, UUID orderId, Instant requestedAt, UUID invoiceId, String customerName) {
    public InvoiceRequestResponse.Status getStatus() {
        return invoiceId == null ? InvoiceRequestResponse.Status.PENDING : InvoiceRequestResponse.Status.ISSUED;
    }
}
