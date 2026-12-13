package cbms_backend.material.service;

import cbms_backend.core.exception.*;
import cbms_backend.core.util.ApiResponse;
import cbms_backend.auth.service.StaffAccess;
import cbms_backend.order.entity.AssignmentRole;
import org.springframework.security.access.AccessDeniedException;
import cbms_backend.material.dto.create_stock_in.CreateStockInRequest;
import cbms_backend.material.dto.create_stock_out.CreateStockOutRequest;
import cbms_backend.material.dto.get_stock_movement.StockMovementResponse;
import cbms_backend.material.entity.Material;
import cbms_backend.material.entity.StockMovement;
import cbms_backend.material.entity.StockMovementType;
import cbms_backend.material.entity.Supplier;
import cbms_backend.material.repository.MaterialRepository;
import cbms_backend.material.repository.StockMovementRepository;
import cbms_backend.material.repository.SupplierRepository;
import cbms_backend.order.entity.Order;
import cbms_backend.order.entity.OrderStatus;
import cbms_backend.order.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class StockMovementServiceImplement implements StockMovementService {

    private final StockMovementRepository stockMovementRepository;
    private final MaterialRepository materialRepository;
    private final SupplierRepository supplierRepository;
    private final OrderRepository orderRepository;

    @Override
    @Transactional
    public ApiResponse<StockMovementResponse> recordStockIn(CreateStockInRequest request) {
        Material material = materialRepository.findByIdForUpdate(request.materialId())
                .orElseThrow(() -> new MaterialNotExistsException("Material does not exist"));

        if (request.supplierId() == null) {
            throw new IllegalArgumentException("Nhập kho phải có nhà cung cấp.");
        }
        Supplier supplier = supplierRepository.lockById(request.supplierId())
                .orElseThrow(() -> new SupplierNotExistsException("Supplier does not exist"));
        requireValidQuantity(request.quantity());

        // Tăng quantity của material theo quantity của StockMovement
        double currentQuantity = material.getQuantity() != null ? material.getQuantity() : 0.0;
        double newQuantity = BigDecimal.valueOf(currentQuantity).add(BigDecimal.valueOf(request.quantity())).doubleValue();
        if (!Double.isFinite(newQuantity)) throw new IllegalArgumentException("Số lượng tồn vượt giới hạn.");
        material.setQuantity(newQuantity);
        materialRepository.save(material);

        // Tạo bản ghi StockMovement với type là IN
        StockMovement stockMovement = new StockMovement();
        stockMovement.setMaterial(material);
        stockMovement.setSupplier(supplier);
        stockMovement.setType(StockMovementType.IN);
        stockMovement.setQuantity(request.quantity());
        stockMovement.setCreatedAt(Instant.now());

        StockMovement saved = stockMovementRepository.save(stockMovement);
        return ApiResponse.success(StockMovementResponse.fromEntity(saved), "Stock in recorded successfully");
    }

    @Override
    @Transactional
    public ApiResponse<StockMovementResponse> recordStockOut(CreateStockOutRequest request, StaffAccess staff) {
        // Take the order lock before the material lock, as cancellation does.
        Order order = orderRepository.findByIdForUpdate(request.orderId())
                .orElseThrow(() -> new OrderNotExistsException("Order does not exist"));
        if (!staff.managesOrders() && (!staff.isSewer() || !order.isAssigned(staff.id(), AssignmentRole.SEWER))) {
            throw new AccessDeniedException("Chỉ được xuất vật tư cho đơn được giao may.");
        }
        requireValidQuantity(request.quantity());
        if (order.getStatus() == OrderStatus.COMPLETED || order.getStatus() == OrderStatus.CANCELED) {
            throw new IllegalArgumentException("Cannot issue materials to a completed or canceled order");
        }

        Material material = materialRepository.findByIdForUpdate(request.materialId())
                .orElseThrow(() -> new MaterialNotExistsException("Material does not exist"));

        double currentQuantity = material.getQuantity() != null ? material.getQuantity() : 0.0;
        if (currentQuantity < request.quantity()) {
            throw new InsufficientStockException(
                    "Insufficient material quantity in stock (available: " + currentQuantity +
                    ", requested: " + request.quantity() + ")"
            );
        }

        material.setQuantity(BigDecimal.valueOf(currentQuantity).subtract(BigDecimal.valueOf(request.quantity())).doubleValue());
        materialRepository.save(material);

        StockMovement stockMovement = new StockMovement();
        stockMovement.setMaterial(material);
        stockMovement.setOrder(order);
        stockMovement.setType(StockMovementType.OUT);
        stockMovement.setQuantity(request.quantity());
        stockMovement.setCreatedAt(Instant.now());

        StockMovement saved = stockMovementRepository.save(stockMovement);
        return ApiResponse.success(StockMovementResponse.fromEntity(saved), "Stock out recorded successfully");
    }

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<StockMovementResponse> getStockMovementById(UUID id) {
        StockMovement movement = stockMovementRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new StockMovementNotExistsException("Stock movement does not exist"));

        return ApiResponse.success(StockMovementResponse.fromEntity(movement), "Stock movement retrieved successfully");
    }

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<List<StockMovementResponse>> getAllStockMovements() {
        return getStockMovementHistory(null, null, null, null, null);
    }

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<List<StockMovementResponse>> getStockMovementHistory(
            StockMovementType type,
            UUID materialId,
            UUID supplierId,
            Instant from,
            Instant to
    ) {
        if (from != null && to != null && from.isAfter(to)) {
            throw new IllegalArgumentException("Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.");
        }
        List<StockMovementResponse> result = stockMovementRepository.findHistory(type, materialId, supplierId, from, to)
                .stream().map(StockMovementResponse::fromEntity).toList();

        return ApiResponse.success(result, "Stock movements retrieved successfully");
    }

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<List<StockMovementResponse>> getStockMovementsByMaterialId(UUID materialId) {
        if (!materialRepository.existsById(materialId)) {
            throw new MaterialNotExistsException("Material does not exist");
        }

        List<StockMovementResponse> movements = stockMovementRepository.findByMaterialIdWithDetails(materialId).stream()
                .map(StockMovementResponse::fromEntity)
                .toList();

        return ApiResponse.success(movements, "Stock movements retrieved successfully");
    }

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<List<StockMovementResponse>> getStockMovementsBySupplierId(UUID supplierId) {
        if (!supplierRepository.existsById(supplierId)) {
            throw new SupplierNotExistsException("Supplier does not exist");
        }

        List<StockMovementResponse> movements = stockMovementRepository.findBySupplierIdWithDetails(supplierId).stream()
                .map(StockMovementResponse::fromEntity)
                .toList();

        return ApiResponse.success(movements, "Supplier stock movements retrieved successfully");
    }

    @Override
    @Transactional
    public ApiResponse<Void> deleteStockMovement(UUID id) {
        StockMovement movement = stockMovementRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new StockMovementNotExistsException("Stock movement does not exist"));
        if (movement.getVoidedAt() != null) {
            return ApiResponse.success("Stock movement already reversed");
        }
        if (movement.getType() == StockMovementType.ADJUSTMENT) {
            throw new CannotDeleteStockMovementException("Không thể xóa nhật ký sửa sai tồn.");
        }

        if (movement.getOrder() != null) {
            Order order = orderRepository.findByIdForUpdate(movement.getOrder().getId())
                    .orElseThrow(() -> new OrderNotExistsException("Order does not exist"));
            if (order.getStatus() == OrderStatus.COMPLETED || order.getStatus() == OrderStatus.CANCELED) {
                throw new CannotDeleteStockMovementException(
                        "Cannot delete stock movements of a completed or canceled order");
            }
        }

        Material material = materialRepository.findByIdForUpdate(movement.getMaterial().getId())
                .orElseThrow(() -> new MaterialNotExistsException("Material does not exist"));
        double currentQuantity = material.getQuantity() != null ? material.getQuantity() : 0.0;
        double movementQuantity = movement.getQuantity() != null ? movement.getQuantity() : 0.0;

        if (movement.getType() == StockMovementType.OUT) {
            material.setQuantity(BigDecimal.valueOf(currentQuantity).add(BigDecimal.valueOf(movementQuantity)).doubleValue());
            materialRepository.save(material);
        } else if (movement.getType() == StockMovementType.IN) {
            if (currentQuantity < movementQuantity) {
                throw new CannotDeleteStockMovementException(
                        "Cannot delete stock-in movement because material quantity (" + currentQuantity +
                        ") is less than movement quantity (" + movementQuantity + ")");
            }
            material.setQuantity(BigDecimal.valueOf(currentQuantity).subtract(BigDecimal.valueOf(movementQuantity)).doubleValue());
            materialRepository.save(material);
        }

        movement.setVoidedAt(Instant.now());
        return ApiResponse.success("Stock movement reversed successfully");
    }
    private void requireValidQuantity(Double quantity) {
        if (quantity == null || !Double.isFinite(quantity) || quantity <= 0) {
            throw new IllegalArgumentException("Số lượng phải là số hữu hạn lớn hơn 0.");
        }
    }
}
