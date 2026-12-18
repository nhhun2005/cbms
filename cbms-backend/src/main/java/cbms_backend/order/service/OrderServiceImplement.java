package cbms_backend.order.service;

import cbms_backend.core.paging.PageQuery;
import cbms_backend.core.exception.*;
import cbms_backend.auth.service.StaffAccess;
import cbms_backend.core.util.ApiResponse;
import cbms_backend.customer.entity.CustomerAddress;
import cbms_backend.customer.entity.CustomerInformation;
import cbms_backend.customer.repository.CustomerAddressRepository;
import cbms_backend.customer.repository.CustomerInformationRepository;
import cbms_backend.invoice.repository.InvoiceRepository;
import cbms_backend.material.repository.StockMovementRepository;
import cbms_backend.material.repository.MaterialRepository;
import cbms_backend.material.entity.Material;
import cbms_backend.material.entity.StockMovement;
import cbms_backend.material.entity.StockMovementType;
import cbms_backend.order.dto.create_order.CreateOrderRequest;
import cbms_backend.order.dto.create_order.CurtainItemRequest;
import cbms_backend.order.dto.get_order.OrderDashboard;
import cbms_backend.order.dto.get_order.OrderListPage;
import cbms_backend.order.dto.get_order.OrderResponse;
import cbms_backend.order.dto.update_order.UpdateOrderAddressRequest;
import cbms_backend.order.dto.update_order.UpdateOrderStatusRequest;
import cbms_backend.order.entity.AssignmentRole;
import cbms_backend.order.entity.Curtain;
import cbms_backend.order.entity.Order;
import cbms_backend.order.entity.OrderAssignment;
import cbms_backend.order.entity.OrderStatus;
import cbms_backend.order.repository.OrderRepository;
import cbms_backend.user.entity.User;
import cbms_backend.user.entity.UserStatus;
import cbms_backend.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.YearMonth;
import java.time.ZoneId;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class OrderServiceImplement implements OrderService {

    private static final ZoneId SHOP_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final OrderRepository orderRepository;
    private final CustomerInformationRepository customerRepository;
    private final CustomerAddressRepository customerAddressRepository;
    private final UserRepository userRepository;
    private final StockMovementRepository stockMovementRepository;
    private final InvoiceRepository invoiceRepository;
    private final MaterialRepository materialRepository;

    @Override
    @Transactional
    public ApiResponse<OrderResponse> createOrder(CreateOrderRequest request) {
        CustomerInformation customer = customerRepository.findById(request.customerId())
                .orElseThrow(() -> new CustomerNotExistsException("Customer does not exist"));

        CustomerAddress address = customerAddressRepository.findById(request.customerAddressId())
                .orElseThrow(() -> new CustomerAddressNotExistsException("Customer address does not exist"));

        if (!address.getCustomer().getId().equals(customer.getId())) {
            throw new IllegalArgumentException("Customer address does not belong to the specified customer");
        }

        if (Boolean.FALSE.equals(address.getIsActive())) {
            throw new IllegalArgumentException("Customer address is inactive");
        }

        User creator = userRepository.findById(request.creatorUserId())
                .orElseThrow(() -> new UserNotExistsException("Creator user does not exist"));

        if (creator.getStatus() != UserStatus.WORKING) {
            throw new IllegalArgumentException("Creator user is not currently working");
        }

        if (request.curtains() == null || request.curtains().isEmpty()) {
            throw new IllegalArgumentException("Order must contain at least one curtain");
        }

        Order order = new Order();
        order.setCustomer(customer);
        order.setCustomerAddress(address);
        order.setStatus(OrderStatus.ORDERED);
        order.setCreatedAt(Instant.now());

        // Create Creator assignment
        OrderAssignment assignment = new OrderAssignment();
        assignment.setUser(creator);
        assignment.setRole(AssignmentRole.CREATOR);
        assignment.setAssignedAt(Instant.now());
        order.addAssignment(assignment);

        // Create Curtains
        for (CurtainItemRequest item : request.curtains()) {
            Curtain curtain = new Curtain();
            curtain.setWidth(item.width());
            curtain.setHeight(item.height());
            order.addCurtain(curtain);
        }

        Order saved = orderRepository.save(order);
        return ApiResponse.success(OrderResponse.fromEntity(saved), "Order created successfully");
    }

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<OrderResponse> getOrderById(UUID id) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new OrderNotExistsException("Order does not exist"));

        return ApiResponse.success(OrderResponse.fromEntity(order), "Order retrieved successfully");
    }

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<List<OrderResponse>> getAllOrders(OrderStatus status, UUID customerId, UUID userId) {
        List<Order> orders = orderRepository.findOrdersWithFilters(status, customerId, userId);
        List<OrderResponse> responses = orders.stream()
                .map(OrderResponse::fromEntity)
                .toList();

        return ApiResponse.success(responses, "Orders retrieved successfully");
    }

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<List<OrderResponse>> getAssignedOrders(OrderStatus status, UUID customerId, StaffAccess staff) {
        var roles = staff.workRoles();
        if (roles.isEmpty()) return ApiResponse.success(List.of());
        return ApiResponse.success(orderRepository.findAssignedOrders(staff.id(), roles, status, customerId).stream()
                .map(order -> OrderResponse.forWorker(order, staff)).toList());
    }

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<OrderListPage> getOrderPage(OrderStatus status, UUID customerId, UUID userId, String query,
            int page, int size, StaffAccess staff) {
        if (page < 0 || size < 1 || size > 100) {
            throw new IllegalArgumentException("Page must be nonnegative and size must be between 1 and 100");
        }
        PageQuery.validateOffset(page, size);
        var roles = staff.workRoles();
        var result = orderRepository.findListPage(status, customerId, userId, query.strip(),
                staff.managesOrders(), roles.contains(AssignmentRole.INSTALLER), staff.id(), roles,
                PageRequest.of(page, size));
        return ApiResponse.success(new OrderListPage(result.getContent(), result.getTotalElements(),
                result.getTotalPages(), result.getNumber()));
    }

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<OrderDashboard> getDashboard(StaffAccess staff) {
        var month = YearMonth.now(SHOP_ZONE);
        var start = month.atDay(1).atStartOfDay(SHOP_ZONE).toInstant();
        var end = month.plusMonths(1).atDay(1).atStartOfDay(SHOP_ZONE).toInstant();
        var roles = staff.workRoles();
        boolean manager = staff.managesOrders();
        var stages = orderRepository.countByStatusForDashboard(manager, staff.id(), roles, start, end);
        var ongoing = orderRepository.findDashboardQueue(manager, staff.id(), roles, PageRequest.of(0, 5));
        long monthly = stages.stream().mapToLong(OrderDashboard.StatusCount::monthly).sum();
        long completed = stages.stream().filter(stage -> stage.status() == OrderStatus.COMPLETED)
                .mapToLong(OrderDashboard.StatusCount::monthly).sum();
        return ApiResponse.success(new OrderDashboard(stages, ongoing, monthly, completed));
    }

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<OrderResponse> getAssignedOrder(UUID id, StaffAccess staff) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new OrderNotExistsException("Order does not exist"));
        if (staff.workRoles().stream().noneMatch(role -> order.isAssigned(staff.id(), role))) {
            throw new AccessDeniedException("Bạn chưa được phân công đơn hàng này.");
        }
        return ApiResponse.success(OrderResponse.forWorker(order, staff));
    }

    @Override
    @Transactional
    public ApiResponse<OrderResponse> updateOrderStatus(UUID id, UpdateOrderStatusRequest request, StaffAccess staff) {
        Order order = orderRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new OrderNotExistsException("Order does not exist"));
        OrderStatus current = order.getStatus();
        OrderStatus next = request.status();
        if (next == null) {
            throw new IllegalArgumentException("Order status must not be null");
        }
        if (!staff.managesOrders()) {
            AssignmentRole role = switch (next) {
                case SEWING, SEWN -> AssignmentRole.SEWER;
                case INSTALLING, COMPLETED -> AssignmentRole.INSTALLER;
                default -> null;
            };
            if (role == null || !staff.workRoles().contains(role) || !order.isAssigned(staff.id(), role)) {
                throw new AccessDeniedException("Bạn không được phân công thực hiện bước này.");
            }
        }
        // Repeated cancellation is safe and must never refund inventory twice.
        if (current == OrderStatus.CANCELED && next == OrderStatus.CANCELED) {
            return ApiResponse.success(OrderResponse.fromEntity(order), "Order already canceled");
        }
        boolean allowed = switch (current) {
            case ORDERED -> next == OrderStatus.SEWING || next == OrderStatus.CANCELED;
            case SEWING -> next == OrderStatus.SEWN;
            case SEWN -> next == OrderStatus.INSTALLING;
            case INSTALLING -> next == OrderStatus.COMPLETED;
            case COMPLETED, CANCELED -> false;
        };
        if (!allowed) {
            throw new IllegalArgumentException("Invalid order status transition: " + current + " -> " + next);
        }
        if (next == OrderStatus.CANCELED) {
            restoreCanceledOrderStock(order);
        }
        order.setStatus(next);
        Order saved = orderRepository.save(order);
        return ApiResponse.success(staff.managesOrders() ? OrderResponse.fromEntity(saved) : OrderResponse.forWorker(saved, staff),
                "Order status updated successfully");
    }

    private void restoreCanceledOrderStock(Order order) {
        // Keep the original OUT history and append compensating IN movements.
        // Lock materials in a stable order to avoid deadlocks across cancellations.
        var totals = new java.util.HashMap<UUID, BigDecimal>();
        for (StockMovement movement : stockMovementRepository.findByOrderIdAndTypeAndVoidedAtIsNull(
                order.getId(), StockMovementType.OUT)) {
            totals.merge(movement.getMaterial().getId(), BigDecimal.valueOf(movement.getQuantity()), BigDecimal::add);
        }
        if (totals.isEmpty()) return;
        var materials = materialRepository.lockForReturn(totals.keySet());
        if (materials.size() != totals.size()) {
            throw new MaterialNotExistsException("Material does not exist");
        }
        for (Material material : materials) {
            BigDecimal quantity = totals.get(material.getId());
            material.setQuantity(BigDecimal.valueOf(material.getQuantity()).add(quantity).doubleValue());
            materialRepository.save(material);
            StockMovement returned = new StockMovement();
            returned.setMaterial(material);
            returned.setOrder(order);
            returned.setType(StockMovementType.IN);
            returned.setQuantity(quantity.doubleValue());
            stockMovementRepository.save(returned);
        }
    }

    @Override
    @Transactional
    public ApiResponse<OrderResponse> updateOrderAddress(UUID id, UpdateOrderAddressRequest request) {
        Order order = orderRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new OrderNotExistsException("Order does not exist"));

        if (order.getStatus() == OrderStatus.COMPLETED) {
            throw new IllegalArgumentException("Cannot update address of a completed order");
        }

        CustomerAddress address = customerAddressRepository.findById(request.customerAddressId())
                .orElseThrow(() -> new CustomerAddressNotExistsException("Customer address does not exist"));

        if (!address.getCustomer().getId().equals(order.getCustomer().getId())) {
            throw new IllegalArgumentException("Customer address does not belong to the order's customer");
        }

        if (Boolean.FALSE.equals(address.getIsActive())) {
            throw new IllegalArgumentException("Customer address is inactive");
        }

        order.setCustomerAddress(address);
        Order saved = orderRepository.save(order);
        return ApiResponse.success(OrderResponse.fromEntity(saved), "Order address updated successfully");
    }

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<Boolean> getDeletionEligibility(UUID id) {
        Order order = orderRepository.findById(id).orElseThrow(() -> new OrderNotExistsException("Order does not exist"));
        return ApiResponse.success(deletionBlocker(order) == null);
    }

    @Override
    @Transactional
    public ApiResponse<Void> deleteOrder(UUID id) {
        Order order = orderRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new OrderNotExistsException("Order does not exist"));

        String blocker = deletionBlocker(order);
        if (blocker != null) throw new CannotDeleteOrderException(blocker);

        orderRepository.delete(order);
        return ApiResponse.success("Order deleted successfully");
    }

    private String deletionBlocker(Order order) {
        if (order.getStatus() != OrderStatus.ORDERED) {
            return "Cannot delete order because its status is not ORDERED";
        }
        if (stockMovementRepository.existsByOrderId(order.getId())) {
            return "Cannot delete order because stock movements are associated with it";
        }
        if (invoiceRepository.existsByOrderId(order.getId())) {
            return "Cannot delete order because an invoice has already been issued for it";
        }
        return null;
    }
}
