package cbms_backend.order.repository;

import cbms_backend.order.entity.Order;
import cbms_backend.order.entity.AssignmentRole;
import cbms_backend.order.entity.OrderStatus;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface OrderRepository extends JpaRepository<Order, UUID> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from Order e where e.id = :id")
    Optional<Order> findByIdForUpdate(@Param("id") UUID id);

    boolean existsByCustomerId(UUID customerId);
    boolean existsByCustomerAddressId(UUID customerAddressId);
    List<Order> findByCustomerId(UUID customerId);
    List<Order> findByStatus(OrderStatus status);
    List<Order> findAllByOrderByCreatedAtDesc();

    @Query("""
        SELECT DISTINCT o FROM Order o
        LEFT JOIN o.assignments a
        WHERE (:status IS NULL OR o.status = :status)
          AND (:customerId IS NULL OR o.customer.id = :customerId)
          AND (:userId IS NULL OR a.user.id = :userId)
        ORDER BY o.createdAt DESC
    """)
    List<Order> findOrdersWithFilters(
            @Param("status") OrderStatus status,
            @Param("customerId") UUID customerId,
            @Param("userId") UUID userId
    );

    @Query("""
        SELECT DISTINCT o FROM Order o JOIN o.assignments a
        WHERE a.user.id = :workerId AND a.role IN :workRoles
          AND (:status IS NULL OR o.status = :status)
          AND (:customerId IS NULL OR o.customer.id = :customerId)
        ORDER BY o.createdAt DESC
        """)
    List<Order> findAssignedOrders(@Param("workerId") UUID workerId,
            @Param("workRoles") Collection<AssignmentRole> workRoles,
            @Param("status") OrderStatus status, @Param("customerId") UUID customerId);

    @Query("""
        SELECT o FROM Order o
        WHERE o.customer.phone = :phone
        ORDER BY o.createdAt DESC, o.id DESC
    """)
    List<Order> findByCustomerPhoneOrderByCreatedAtDesc(@Param("phone") String phone, Pageable pageable);

    @Query("""
        SELECT o FROM Order o WHERE o.customer.phone = :phone
        ORDER BY o.createdAt DESC, o.id DESC
        """)
    Slice<Order> findPublicOrderSlice(@Param("phone") String phone, Pageable pageable);

    @Query("""
        SELECT o FROM Order o
        WHERE o.id = :id AND o.customer.phone = :phone
    """)
    Optional<Order> findByIdAndCustomerPhone(@Param("id") UUID id, @Param("phone") String phone);
}
