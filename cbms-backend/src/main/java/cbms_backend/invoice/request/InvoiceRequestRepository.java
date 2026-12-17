package cbms_backend.invoice.request;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;
import java.util.UUID;

public interface InvoiceRequestRepository extends JpaRepository<InvoiceRequest, UUID> {
    Optional<InvoiceRequest> findByOrderId(UUID orderId);
    Page<InvoiceRequest> findAllByOrderByRequestedAtAsc(Pageable pageable);

    @Query("""
        SELECT count(r) FROM InvoiceRequest r WHERE NOT EXISTS (
            SELECT 1 FROM Invoice i WHERE i.order = r.order
        )
        """)
    long countPending();
}
