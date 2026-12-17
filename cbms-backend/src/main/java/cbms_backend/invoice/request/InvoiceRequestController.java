package cbms_backend.invoice.request;

import cbms_backend.core.util.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequiredArgsConstructor
public class InvoiceRequestController {
    private final InvoiceRequestService service;

    @PostMapping("/api/v1/public/orders/{orderId}/invoice-request")
    public ResponseEntity<ApiResponse<InvoiceRequestResponse>> submit(
            @PathVariable UUID orderId, @Valid @RequestBody InvoiceRequestPhone request) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.submit(orderId, request.phone()));
    }

    @PostMapping("/api/v1/public/orders/{orderId}/invoice-request/lookup")
    public ResponseEntity<ApiResponse<InvoiceRequestResponse>> status(
            @PathVariable UUID orderId, @Valid @RequestBody InvoiceRequestPhone request) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.getStatus(orderId, request.phone()));
    }

    @GetMapping("/api/v1/invoice-requests")
    public ResponseEntity<ApiResponse<Page<InvoiceRequestResponse>>> list(
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.list(page, size));
    }

    @GetMapping("/api/v1/invoice-requests/pending-count")
    public ResponseEntity<ApiResponse<Long>> countPending() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.countPending());
    }
}
