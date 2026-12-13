package cbms_backend.invoice.request;

import cbms_backend.order.entity.Order;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

@Entity
@Table(name = "invoice_requests")
@Getter
@Setter
@NoArgsConstructor
public class InvoiceRequest {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", nullable = false, unique = true)
    private Order order;

    @Column(name = "requested_at", nullable = false, updatable = false)
    private Instant requestedAt = Instant.now().truncatedTo(ChronoUnit.MICROS);
}
