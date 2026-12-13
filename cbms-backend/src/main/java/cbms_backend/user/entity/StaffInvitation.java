package cbms_backend.user.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.Arrays;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Entity
@Table(name = "staff_invitations")
@Getter
@NoArgsConstructor
public class StaffInvitation {
    @Id
    private String phone;

    private String name;

    @Column(name = "token_hash")
    private String tokenHash;

    @Column(name = "role_ids")
    private String roleIds;

    @Column(name = "expires_at")
    private Instant expiresAt;

    public Set<UUID> roleIdentifiers() {
        return Arrays.stream(roleIds.split(",")).map(UUID::fromString).collect(Collectors.toSet());
    }
}
