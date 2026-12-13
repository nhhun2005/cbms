package cbms_backend.auth.service;

import cbms_backend.auth.dto.SessionUserResponse;
import cbms_backend.order.entity.AssignmentRole;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import java.security.Principal;
import java.text.Normalizer;
import java.util.EnumSet;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

public record StaffAccess(SessionUserResponse user) implements Principal {
    public enum Kind { OWNER, RECEPTIONIST, SEWER, INSTALLER }

    public UUID id() {
        return user.id();
    }

    @Override
    public String getName() {
        return id().toString();
    }

    public Authentication authentication() {
        var authorities = user.permissions().stream().map(SimpleGrantedAuthority::new).toList();
        return UsernamePasswordAuthenticationToken.authenticated(this, null, authorities);
    }

    public static StaffAccess require(Principal principal) {
        if (principal instanceof Authentication authentication && authentication.isAuthenticated()
                && authentication.getPrincipal() instanceof StaffAccess staff) {
            return staff;
        }
        throw new AccessDeniedException("Không có phiên làm việc hợp lệ.");
    }

    public boolean has(String permission) {
        return user.permissions().contains(permission);
    }

    public boolean isOwner() {
        return kinds(user.roles()).contains(Kind.OWNER);
    }

    public boolean managesOrders() {
        return kinds(user.roles()).stream().anyMatch(kind -> kind == Kind.OWNER || kind == Kind.RECEPTIONIST);
    }

    public boolean isKnown() {
        return !kinds(user.roles()).isEmpty();
    }

    public boolean isSewer() {
        return kinds(user.roles()).contains(Kind.SEWER);
    }

    public Set<AssignmentRole> workRoles() {
        var roles = EnumSet.noneOf(AssignmentRole.class);
        var kinds = kinds(user.roles());
        if (kinds.contains(Kind.SEWER)) roles.add(AssignmentRole.SEWER);
        if (kinds.contains(Kind.INSTALLER)) roles.add(AssignmentRole.INSTALLER);
        return roles;
    }

    public static Set<Kind> kinds(Iterable<String> names) {
        var kinds = EnumSet.noneOf(Kind.class);
        for (String name : names) {
            String key = Normalizer.normalize(name, Normalizer.Form.NFD)
                    .replaceAll("\\p{M}", "").replace('đ', 'd').replace('Đ', 'D')
                    .strip().toUpperCase(Locale.ROOT).replaceAll("[\\s-]+", "_");
            switch (key) {
                case "OWNER", "SHOP_OWNER", "CHU_TIEM", "CHU_CUA_HANG" -> kinds.add(Kind.OWNER);
                case "RECEPTIONIST", "LE_TAN" -> kinds.add(Kind.RECEPTIONIST);
                case "SEWER", "THO_MAY" -> kinds.add(Kind.SEWER);
                case "INSTALLER", "THO_LAP_DAT" -> kinds.add(Kind.INSTALLER);
                default -> { }
            }
        }
        return kinds;
    }
}
