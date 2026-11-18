package cbms_backend.auth;

import cbms_backend.auth.dto.LoginRequest;
import cbms_backend.auth.service.SessionAuthService;
import cbms_backend.core.exception.InvalidUserCredentialsException;
import cbms_backend.user.entity.*;
import cbms_backend.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class SessionAuthServiceTest {
    private final UserRepository users = mock(UserRepository.class);
    private final BCryptPasswordEncoder passwords = new BCryptPasswordEncoder(4);
    private SessionAuthService service;
    private User user;

    @BeforeEach void setup() {
        service = new SessionAuthService(users, passwords);
        user = new User();
        user.setId(UUID.randomUUID());
        user.setName("Nhân viên kiểm thử");
        user.setPhone("0901234567");
        user.setPassword(passwords.encode("test-pass"));
        user.setStatus(UserStatus.WORKING);
        Role role = new Role(); role.setName("SEWER");
        Permission permission = new Permission(); permission.setName("VIEW_ORDERS");
        role.setPermissions(Set.of(permission)); user.setRoles(Set.of(role));
    }

    @Test void validatesBcryptAndReturnsRolesWithoutPassword() {
        when(users.findByPhone(user.getPhone())).thenReturn(Optional.of(user));
        var response = service.login(new LoginRequest(user.getPhone(), "test-pass"));
        assertEquals(user.getId(), response.id());
        assertEquals(Set.of("SEWER"), response.roles());
        assertEquals(Set.of("VIEW_ORDERS"), response.permissions());
        verify(users, never()).save(any());
    }

    @Test void unknownPhoneWrongPasswordAndInactiveAccountHaveSameError() {
        when(users.findByPhone(user.getPhone())).thenReturn(Optional.empty());
        String unknown = assertThrows(InvalidUserCredentialsException.class,
                () -> service.login(new LoginRequest(user.getPhone(), "test-pass"))).getMessage();
        when(users.findByPhone(user.getPhone())).thenReturn(Optional.of(user));
        String wrong = assertThrows(InvalidUserCredentialsException.class,
                () -> service.login(new LoginRequest(user.getPhone(), "wrong-pass"))).getMessage();
        user.setStatus(UserStatus.INACTIVE);
        String inactive = assertThrows(InvalidUserCredentialsException.class,
                () -> service.login(new LoginRequest(user.getPhone(), "test-pass"))).getMessage();
        assertEquals(unknown, wrong); assertEquals(wrong, inactive);
    }

    @Test void rechecksWorkingStatusAndDeletedUsersForExistingSessions() {
        when(users.findByIdWithRoles(user.getId())).thenReturn(Optional.of(user));
        assertEquals(user.getId(), service.currentUser(user.getId()).id());
        user.setStatus(UserStatus.INACTIVE);
        assertThrows(InvalidUserCredentialsException.class, () -> service.currentUser(user.getId()));
        when(users.findByIdWithRoles(user.getId())).thenReturn(Optional.empty());
        assertThrows(InvalidUserCredentialsException.class, () -> service.currentUser(user.getId()));
    }
}
