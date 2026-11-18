package cbms_backend.auth.dto;

import cbms_backend.user.entity.User;
import cbms_backend.user.entity.UserStatus;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

public record SessionUserResponse(UUID id, String name, String phone, UserStatus status,
                                  Set<String> roles, Set<String> permissions) {
    public static SessionUserResponse fromEntity(User user) {
        return new SessionUserResponse(user.getId(), user.getName(), user.getPhone(), user.getStatus(),
                user.getRoles().stream().map(role -> role.getName()).collect(Collectors.toSet()),
                user.getRoles().stream().flatMap(role -> role.getPermissions().stream())
                        .map(permission -> permission.getName()).collect(Collectors.toSet()));
    }
}
