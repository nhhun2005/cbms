package cbms_backend.invoice.request;

import cbms_backend.order.entity.Order;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface InvoiceRequestOrderRepository extends Repository<Order, UUID> {
    // Serialize submissions for the same order before checking/creating its unique request.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from Order o where o.id = :id and o.customer.phone = :phone")
    Optional<Order> findOwnedOrderForUpdate(@Param("id") UUID id, @Param("phone") String phone);

    Optional<Order> findByIdAndCustomerPhone(UUID id, String phone);
}
