package cbms_backend.order.controller;

import cbms_backend.core.util.ApiResponse;
import cbms_backend.auth.service.StaffAccess;
import cbms_backend.order.dto.create_order.CreateOrderRequest;
import cbms_backend.order.dto.get_order.OrderDashboard;
import cbms_backend.order.dto.get_order.OrderListPage;
import cbms_backend.order.dto.get_order.OrderResponse;
import cbms_backend.order.dto.update_order.UpdateOrderAddressRequest;
import cbms_backend.order.dto.update_order.UpdateOrderStatusRequest;
import cbms_backend.order.entity.OrderStatus;
import cbms_backend.order.service.OrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @PostMapping
    public ResponseEntity<ApiResponse<OrderResponse>> createOrder(
            @Valid @RequestBody CreateOrderRequest request, Authentication authentication
    ) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(orderService.createOrder(new CreateOrderRequest(request.customerId(), request.customerAddressId(),
                        StaffAccess.require(authentication).id(), request.curtains())));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<OrderResponse>> getOrderById(@PathVariable UUID id, Authentication authentication) {
        var staff = StaffAccess.require(authentication);
        return ResponseEntity.ok(staff.managesOrders()
                ? orderService.getOrderById(id) : orderService.getAssignedOrder(id, staff));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<OrderResponse>>> getAllOrders(
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(required = false) UUID customerId,
            @RequestParam(required = false) UUID userId, Authentication authentication
    ) {
        var staff = StaffAccess.require(authentication);
        return ResponseEntity.ok(staff.managesOrders()
                ? orderService.getAllOrders(status, customerId, userId)
                : orderService.getAssignedOrders(status, customerId, staff));
    }

    @GetMapping("/page")
    public ResponseEntity<ApiResponse<OrderListPage>> getOrderPage(
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(required = false) UUID customerId,
            @RequestParam(required = false) UUID userId,
            @RequestParam(defaultValue = "") String query,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size,
            Authentication authentication
    ) {
        return ResponseEntity.ok(orderService.getOrderPage(status, customerId, userId, query,
                page, size, StaffAccess.require(authentication)));
    }

    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponse<OrderDashboard>> getDashboard(Authentication authentication) {
        return ResponseEntity.ok(orderService.getDashboard(StaffAccess.require(authentication)));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<OrderResponse>> updateOrderStatus(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateOrderStatusRequest request, Authentication authentication
    ) {
        return ResponseEntity.ok(orderService.updateOrderStatus(id, request, StaffAccess.require(authentication)));
    }

    @PutMapping("/{id}/address")
    public ResponseEntity<ApiResponse<OrderResponse>> updateOrderAddress(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateOrderAddressRequest request
    ) {
        return ResponseEntity.ok(orderService.updateOrderAddress(id, request));
    }

    @GetMapping("/{id}/deletable")
    public ResponseEntity<ApiResponse<Boolean>> getDeletionEligibility(@PathVariable UUID id) {
        return ResponseEntity.ok(orderService.getDeletionEligibility(id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteOrder(@PathVariable UUID id) {
        return ResponseEntity.ok(orderService.deleteOrder(id));
    }
}
