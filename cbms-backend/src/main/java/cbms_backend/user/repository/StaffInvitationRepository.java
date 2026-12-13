package cbms_backend.user.repository;

import cbms_backend.user.entity.StaffInvitation;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Optional;

public interface StaffInvitationRepository extends JpaRepository<StaffInvitation, String> {
    Optional<StaffInvitation> findByTokenHash(String tokenHash);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select invitation from StaffInvitation invitation where invitation.tokenHash = :tokenHash")
    Optional<StaffInvitation> lockByTokenHash(@Param("tokenHash") String tokenHash);

    @Modifying
    @Query(value = """
            insert into staff_invitations(phone, token_hash, name, role_ids, expires_at)
            values (:phone, :hash, :name, :roles, :expiresAt)
            on conflict (phone) do update set token_hash = excluded.token_hash,
                name = excluded.name, role_ids = excluded.role_ids, expires_at = excluded.expires_at
            """, nativeQuery = true)
    void replaceForPhone(@Param("phone") String phone, @Param("hash") String hash,
            @Param("name") String name, @Param("roles") String roles, @Param("expiresAt") Instant expiresAt);
}
