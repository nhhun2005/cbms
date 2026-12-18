package cbms_backend.material.repository;

import cbms_backend.material.entity.Material;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface MaterialRepository extends JpaRepository<Material, UUID> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from Material e where e.id = :id")
    Optional<Material> findByIdForUpdate(@Param("id") UUID id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select m from Material m where m.id in :ids order by m.id")
    java.util.List<Material> lockForReturn(@Param("ids") java.util.Set<UUID> ids);

    Optional<Material> findByName(String name);
    boolean existsByName(String name);
    boolean existsByNameAndIdNot(String name, UUID id);
}
