package cbms_backend.user.repository;

import cbms_backend.user.entity.Permission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface PermissionRepository extends JpaRepository<Permission, UUID> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT item FROM Permission item WHERE item.id = :id")
    Optional<Permission> lockById(@Param("id") UUID id);

    boolean existsByName(String name);
    Optional<Permission> findByName(String name);

    @Query("SELECT COUNT(r) FROM Role r JOIN r.permissions p WHERE p.id = :permissionId")
    long countRolesByPermissionId(@Param("permissionId") UUID permissionId);
}

