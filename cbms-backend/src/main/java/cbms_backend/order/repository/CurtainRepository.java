package cbms_backend.order.repository;

import cbms_backend.order.entity.Curtain;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface CurtainRepository extends JpaRepository<Curtain, UUID> {
    @Query("select c.order.id from Curtain c where c.id = :id")
    Optional<UUID> findOrderIdById(@Param("id") UUID id);

    List<Curtain> findByOrderId(UUID orderId);
    long countByOrderId(UUID orderId);
}
