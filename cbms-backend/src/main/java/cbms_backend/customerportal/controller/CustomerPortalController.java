package cbms_backend.customerportal.controller;

import cbms_backend.core.util.ApiResponse;
import cbms_backend.customerportal.dto.CustomerOrderLookupRequest;
import cbms_backend.customerportal.dto.CustomerOrderResponse;
import cbms_backend.customerportal.dto.CustomerOrderPage;
import cbms_backend.customerportal.service.CustomerPortalService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/public/orders")
@RequiredArgsConstructor
public class CustomerPortalController {

    private final CustomerPortalService customerPortalService;

    @PostMapping("/lookup")
    public ResponseEntity<ApiResponse<List<CustomerOrderResponse>>> lookupOrders(
            @Valid @RequestBody CustomerOrderLookupRequest request,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        ApiResponse<List<CustomerOrderResponse>> response =
                customerPortalService.lookupOrdersByPhone(request.phone(), page, size);

        return ResponseEntity.ok()
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .body(response);
    }

    @PostMapping("/lookup/page")
    public ResponseEntity<ApiResponse<CustomerOrderPage>> lookupPage(@Valid @RequestBody CustomerOrderLookupRequest request,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok().header(HttpHeaders.CACHE_CONTROL, "no-store")
                .body(customerPortalService.lookupOrderPage(request.phone(), page, size));
    }

    @PostMapping("/{id}/lookup")
    public ResponseEntity<ApiResponse<CustomerOrderResponse>> lookupOrderById(
            @PathVariable UUID id,
            @Valid @RequestBody CustomerOrderLookupRequest request
    ) {
        ApiResponse<CustomerOrderResponse> response =
                customerPortalService.lookupOrderByIdAndPhone(id, request.phone());

        return ResponseEntity.ok()
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .body(response);
    }
}
