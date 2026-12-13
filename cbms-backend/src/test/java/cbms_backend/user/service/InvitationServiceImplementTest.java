package cbms_backend.user.service;

import cbms_backend.core.exception.InvalidInvitationTokenException;
import cbms_backend.core.exception.InvitationTokenExpiredException;
import cbms_backend.core.exception.RoleNotExistsException;
import cbms_backend.core.exception.UserAlreadyExistsException;
import cbms_backend.user.dto.invitation.AcceptInvitationRequest;
import cbms_backend.user.dto.invitation.CreateInvitationRequest;
import cbms_backend.user.entity.Role;
import cbms_backend.user.entity.StaffInvitation;
import cbms_backend.user.entity.User;
import cbms_backend.user.repository.RoleRepository;
import cbms_backend.user.repository.StaffInvitationRepository;
import cbms_backend.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class InvitationServiceImplementTest {
    private static final String PHONE = "0354023611";
    private final UUID roleId = UUID.randomUUID();

    @Mock StaffInvitationRepository invitations;
    @Mock UserRepository users;
    @Mock RoleRepository roles;
    @Mock PasswordEncoder passwords;
    @InjectMocks InvitationServiceImplement service;

    @BeforeEach
    void configure() {
        ReflectionTestUtils.setField(service, "frontendUrl", "http://localhost:4200/set-password");
        ReflectionTestUtils.setField(service, "ttlHours", 24);
    }

    @Test
    void createsAnExpiringLinkAndStoresOnlyItsDigest() {
        when(roles.findAllById(Set.of(roleId))).thenReturn(List.of(new Role()));
        var response = service.createInvitation(new CreateInvitationRequest("Nhân viên", PHONE, Set.of(roleId))).getData();
        assertTrue(response.invitationUrl().endsWith("token=" + response.token()));
        assertTrue(response.expiresAt().isAfter(Instant.now()));
        verify(invitations).replaceForPhone(eq(PHONE), argThat(hash -> !hash.equals(response.token()) && hash.length() == 64),
                eq("Nhân viên"), eq(roleId.toString()), eq(response.expiresAt()));
    }

    @Test
    void refusesAnInvitationForAnExistingAccount() {
        when(users.existsByPhone(PHONE)).thenReturn(true);
        assertThrows(UserAlreadyExistsException.class,
                () -> service.createInvitation(new CreateInvitationRequest("Nhân viên", PHONE, Set.of(roleId))));
        verifyNoInteractions(invitations);
    }

    @Test
    void refusesAnInvitationWithoutAnyRole() {
        assertThrows(IllegalArgumentException.class,
                () -> service.createInvitation(new CreateInvitationRequest("Nhân viên", PHONE, Set.of())));
        verifyNoInteractions(invitations);
    }

    @Test
    void refusesAnInvitationForAnUnknownRole() {
        assertThrows(RoleNotExistsException.class,
                () -> service.createInvitation(new CreateInvitationRequest("Nhân viên", PHONE, Set.of(roleId))));
        verifyNoInteractions(invitations);
    }

    @Test
    void returnsTheInviteeAndExpiryForAValidLink() {
        var invitation = invitation(Instant.now().plusSeconds(600));
        when(invitations.findByTokenHash(anyString())).thenReturn(Optional.of(invitation));
        when(roles.findAllById(Set.of(roleId))).thenReturn(List.of(new Role()));
        var result = service.verifyInvitation("valid-link").getData();
        assertEquals(PHONE, result.phone());
        assertEquals("Nhân viên", result.name());
        assertEquals(invitation.getExpiresAt(), result.expiresAt());
    }

    @Test
    void refusesAnUnknownOrConsumedLink() {
        assertThrows(InvalidInvitationTokenException.class, () -> service.verifyInvitation("unknown"));
        assertThrows(InvalidInvitationTokenException.class,
                () -> service.acceptInvitation(new AcceptInvitationRequest("unknown", "test-password")));
    }

    @Test
    void refusesAnExpiredLink() {
        when(invitations.findByTokenHash(anyString())).thenReturn(Optional.of(invitation(Instant.now().minusSeconds(60))));
        assertThrows(InvitationTokenExpiredException.class, () -> service.verifyInvitation("expired"));
    }

    @Test
    void refusesAcceptanceIfTheInvitedRoleWasRemoved() {
        when(invitations.lockByTokenHash(anyString())).thenReturn(Optional.of(invitation(Instant.now().plusSeconds(600))));
        assertThrows(RoleNotExistsException.class,
                () -> service.acceptInvitation(new AcceptInvitationRequest("removed-role", "test-password")));
        verify(users, never()).save(any());
        verify(invitations, never()).delete(any());
    }

    @Test
    void acceptsTheInvitationAndAssignsTheDesignatedRole() {
        var invite = invitation(Instant.now().plusSeconds(600));
        var role = new Role();
        role.setId(roleId);
        role.setName("Thợ may");
        when(invitations.lockByTokenHash(anyString())).thenReturn(Optional.of(invite));
        when(roles.findAllById(Set.of(roleId))).thenReturn(List.of(role));
        when(passwords.encode("test-password")).thenReturn("encoded");
        when(users.save(any(User.class))).thenAnswer(call -> call.getArgument(0));
        var account = service.acceptInvitation(new AcceptInvitationRequest("valid-link", "test-password")).getData();
        assertEquals(PHONE, account.phone());
        assertEquals(Set.of("Thợ may"), account.roles());
        verify(invitations).delete(invite);
    }

    private StaffInvitation invitation(Instant expiresAt) {
        var invitation = new StaffInvitation();
        ReflectionTestUtils.setField(invitation, "phone", PHONE);
        ReflectionTestUtils.setField(invitation, "name", "Nhân viên");
        ReflectionTestUtils.setField(invitation, "roleIds", roleId.toString());
        ReflectionTestUtils.setField(invitation, "expiresAt", expiresAt);
        return invitation;
    }
}
