package cbms_backend.order.repository;

import cbms_backend.order.entity.Order;
import cbms_backend.order.entity.AssignmentRole;
import cbms_backend.order.entity.OrderStatus;
import cbms_backend.order.dto.get_order.OrderDashboard;
import cbms_backend.order.dto.get_order.OrderListItem;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface OrderRepository extends JpaRepository<Order, UUID> {
    String STAFF_SCOPE = """
        (:manager = true OR EXISTS (
            SELECT 1 FROM OrderAssignment a
            WHERE a.order = o AND a.user.id = :staffId AND a.role IN :workRoles
        ))
        """;

    String VISIBLE_PHONE = """
        CASE WHEN :manager = true OR (:installer = true AND EXISTS (
            SELECT 1 FROM OrderAssignment a WHERE a.order = o AND a.user.id = :staffId
            AND a.role = cbms_backend.order.entity.AssignmentRole.INSTALLER
        )) THEN c.phone ELSE NULL END
        """;

    String LIST_FILTERS = """
        FROM Order o JOIN o.customer c WHERE
        """ + STAFF_SCOPE + """
        AND (:status IS NULL OR o.status = :status)
        AND (:customerId IS NULL OR c.id = :customerId)
        AND (:manager = false OR :userId IS NULL OR EXISTS (
            SELECT 1 FROM OrderAssignment a WHERE a.order = o AND a.user.id = :userId
        ))
        AND (:query = '' OR locate(lower(:query), lower(c.name)) > 0
            OR locate(lower(:query), lower(cast(o.id as String))) > 0
            OR locate(lower(:query), lower(
        """ + VISIBLE_PHONE + """
            )) > 0)
        """;

    @Query(value = """
        SELECT new cbms_backend.order.dto.get_order.OrderListItem(o.id, c.name,
        """ + VISIBLE_PHONE + """
        , o.status, o.createdAt)
        """ + LIST_FILTERS + " ORDER BY o.createdAt DESC, o.id DESC",
        countQuery = "SELECT count(o) " + LIST_FILTERS)
    Page<OrderListItem> findListPage(@Param("status") OrderStatus status,
            @Param("customerId") UUID customerId, @Param("userId") UUID userId, @Param("query") String query,
            @Param("manager") boolean manager, @Param("installer") boolean installer, @Param("staffId") UUID staffId,
            @Param("workRoles") Collection<AssignmentRole> workRoles, Pageable pageable);

    @Query("""
        SELECT new cbms_backend.order.dto.get_order.OrderDashboard$StatusCount(o.status, count(o),
            sum(CASE WHEN o.createdAt >= :start AND o.createdAt < :end THEN 1L ELSE 0L END))
        FROM Order o WHERE
        """ + STAFF_SCOPE + " GROUP BY o.status")
    List<OrderDashboard.StatusCount> countByStatusForDashboard(@Param("manager") boolean manager,
            @Param("staffId") UUID staffId, @Param("workRoles") Collection<AssignmentRole> workRoles,
            @Param("start") Instant start, @Param("end") Instant end);

    @Query("""
        SELECT new cbms_backend.order.dto.get_order.OrderDashboard$QueueOrder(o.id, c.name, o.status, o.createdAt)
        FROM Order o JOIN o.customer c WHERE
        """ + STAFF_SCOPE + """
        AND o.status NOT IN (cbms_backend.order.entity.OrderStatus.COMPLETED, cbms_backend.order.entity.OrderStatus.CANCELED)
        ORDER BY o.createdAt, o.id
        """)
    List<OrderDashboard.QueueOrder> findDashboardQueue(@Param("manager") boolean manager,
            @Param("staffId") UUID staffId, @Param("workRoles") Collection<AssignmentRole> workRoles, Pageable pageable);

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
        JOIN FETCH o.customer LEFT JOIN FETCH o.customerAddress
        LEFT JOIN FETCH o.assignments items LEFT JOIN FETCH items.user
        WHERE (:status IS NULL OR o.status = :status)
          AND (:customerId IS NULL OR o.customer.id = :customerId)
          AND (:userId IS NULL OR EXISTS (
              SELECT 1 FROM OrderAssignment a WHERE a.order = o AND a.user.id = :userId
          ))
        ORDER BY o.createdAt DESC
    """)
    List<Order> findOrdersWithFilters(
            @Param("status") OrderStatus status,
            @Param("customerId") UUID customerId,
            @Param("userId") UUID userId
    );

    @Query("""
        SELECT DISTINCT o FROM Order o
        JOIN FETCH o.customer LEFT JOIN FETCH o.customerAddress
        LEFT JOIN FETCH o.assignments items LEFT JOIN FETCH items.user
        WHERE EXISTS (SELECT 1 FROM OrderAssignment a
                      WHERE a.order = o AND a.user.id = :workerId AND a.role IN :workRoles)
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
