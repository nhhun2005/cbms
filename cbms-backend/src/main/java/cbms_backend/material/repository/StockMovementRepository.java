package cbms_backend.material.repository;

import cbms_backend.material.entity.StockMovement;
import cbms_backend.material.entity.StockMovementType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;

import java.util.List;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface StockMovementRepository extends JpaRepository<StockMovement, UUID> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from StockMovement e where e.id = :id")
    Optional<StockMovement> findByIdForUpdate(@Param("id") UUID id);

    List<StockMovement> findByMaterialId(UUID materialId);
    List<StockMovement> findByOrderId(UUID orderId);
    List<StockMovement> findByOrderIdAndTypeAndVoidedAtIsNull(UUID orderId, StockMovementType type);
    List<StockMovement> findBySupplierId(UUID supplierId);
    List<StockMovement> findByType(StockMovementType type);
    boolean existsByMaterialId(UUID materialId);
    boolean existsBySupplierId(UUID supplierId);
    boolean existsByOrderId(UUID orderId);

    @Query("SELECT sm FROM StockMovement sm LEFT JOIN FETCH sm.material WHERE sm.order.id = :orderId AND sm.type = :type AND sm.voidedAt IS NULL")
    List<StockMovement> findByOrderIdAndTypeWithMaterial(@Param("orderId") UUID orderId, @Param("type") StockMovementType type);

    @Query("SELECT sm FROM StockMovement sm LEFT JOIN FETCH sm.material LEFT JOIN FETCH sm.supplier LEFT JOIN FETCH sm.order WHERE sm.id = :id")
    Optional<StockMovement> findByIdWithDetails(@Param("id") UUID id);

    @Query("SELECT sm FROM StockMovement sm LEFT JOIN FETCH sm.material LEFT JOIN FETCH sm.supplier LEFT JOIN FETCH sm.order ORDER BY sm.createdAt DESC")
    List<StockMovement> findAllWithDetails();

    @Query("SELECT sm FROM StockMovement sm LEFT JOIN FETCH sm.material LEFT JOIN FETCH sm.supplier LEFT JOIN FETCH sm.order WHERE sm.material.id = :materialId ORDER BY sm.createdAt DESC")
    List<StockMovement> findByMaterialIdWithDetails(@Param("materialId") UUID materialId);

    @Query("SELECT sm FROM StockMovement sm LEFT JOIN FETCH sm.material LEFT JOIN FETCH sm.supplier LEFT JOIN FETCH sm.order WHERE sm.supplier.id = :supplierId ORDER BY sm.createdAt DESC")
    List<StockMovement> findBySupplierIdWithDetails(@Param("supplierId") UUID supplierId);

    @Query("""
        SELECT sm FROM StockMovement sm
        LEFT JOIN FETCH sm.material
        LEFT JOIN FETCH sm.supplier
        LEFT JOIN FETCH sm.order
        WHERE (:type IS NULL OR sm.type = :type)
          AND (:materialId IS NULL OR sm.material.id = :materialId)
          AND (:supplierId IS NULL OR sm.supplier.id = :supplierId)
          AND sm.createdAt >= COALESCE(:from, sm.createdAt)
          AND sm.createdAt <= COALESCE(:to, sm.createdAt)
        ORDER BY sm.createdAt DESC, sm.id DESC
    """)
    List<StockMovement> findHistory(
            @Param("type") StockMovementType type,
            @Param("materialId") UUID materialId,
            @Param("supplierId") UUID supplierId,
            @Param("from") Instant from, @Param("to") Instant to
    );
}
