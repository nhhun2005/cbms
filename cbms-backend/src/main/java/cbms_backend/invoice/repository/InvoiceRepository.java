package cbms_backend.invoice.repository;

import cbms_backend.invoice.entity.Invoice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface InvoiceRepository extends JpaRepository<Invoice, UUID> {
    List<Invoice> findByOrderIdIn(List<UUID> orderIds);
    Optional<Invoice> findByOrderId(UUID orderId);
    boolean existsByOrderId(UUID orderId);
    @org.springframework.data.jpa.repository.EntityGraph(attributePaths = "customer")
    List<Invoice> findByCustomerId(UUID customerId);
    @org.springframework.data.jpa.repository.EntityGraph(attributePaths = "customer")
    List<Invoice> findAllByOrderByIssuedAtDesc();
}
