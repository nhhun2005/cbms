package cbms_backend.user.service;

import cbms_backend.core.exception.InvalidInvitationTokenException;
import cbms_backend.core.exception.InvitationTokenExpiredException;
import cbms_backend.core.exception.RoleNotExistsException;
import cbms_backend.core.exception.UserAlreadyExistsException;
import cbms_backend.core.util.ApiResponse;
import cbms_backend.user.dto.get_user.GetUserResponse;
import cbms_backend.user.dto.invitation.AcceptInvitationRequest;
import cbms_backend.user.dto.invitation.CreateInvitationRequest;
import cbms_backend.user.dto.invitation.CreateInvitationResponse;
import cbms_backend.user.dto.invitation.VerifyInvitationResponse;
import cbms_backend.user.entity.Role;
import cbms_backend.user.entity.StaffInvitation;
import cbms_backend.user.entity.User;
import cbms_backend.user.entity.UserStatus;
import cbms_backend.user.repository.RoleRepository;
import cbms_backend.user.repository.StaffInvitationRepository;
import cbms_backend.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HexFormat;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class InvitationServiceImplement implements InvitationService {
    private final StaffInvitationRepository invitations;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.invitation.frontend-url:http://localhost:4200/set-password}")
    private String frontendUrl;

    @Value("${app.invitation.ttl-hours:24}")
    private int ttlHours;

    @Override
    @Transactional
    public ApiResponse<CreateInvitationResponse> createInvitation(CreateInvitationRequest request) {
        String phone = request.phone().strip();
        assertPhoneAvailable(phone);
        requireRoles(request.roleIds());

        String token = UUID.randomUUID().toString().replace("-", "") + UUID.randomUUID().toString().replace("-", "");
        Instant expiresAt = Instant.now().plus(ttlHours, ChronoUnit.HOURS).truncatedTo(ChronoUnit.MICROS);
        String roleIds = request.roleIds().stream().map(UUID::toString).sorted().collect(Collectors.joining(","));
        invitations.replaceForPhone(phone, hash(token), request.name().strip(), roleIds, expiresAt);
        // The upsert may have waited for a concurrent acceptance of a previous invitation.
        assertPhoneAvailable(phone);

        String delimiter = frontendUrl.contains("?") ? "&" : "?";
        String invitationUrl = frontendUrl + delimiter + "token=" + token;
        return ApiResponse.success(new CreateInvitationResponse(token, invitationUrl, expiresAt),
                "Invitation link created successfully");
    }

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<VerifyInvitationResponse> verifyInvitation(String token) {
        var invitation = invitations.findByTokenHash(hash(token)).orElseThrow(InvitationServiceImplement::invalidLink);
        assertUnexpired(invitation);
        assertPhoneAvailable(invitation.getPhone());
        requireRoles(invitation.roleIdentifiers());
        return ApiResponse.success(new VerifyInvitationResponse(invitation.getName(), invitation.getPhone(),
                invitation.getExpiresAt()), "Invitation token is valid");
    }

    @Override
    @Transactional
    public ApiResponse<GetUserResponse> acceptInvitation(AcceptInvitationRequest request) {
        var invitation = invitations.lockByTokenHash(hash(request.token())).orElseThrow(InvitationServiceImplement::invalidLink);
        assertUnexpired(invitation);
        assertPhoneAvailable(invitation.getPhone());
        List<Role> roles = requireRoles(invitation.roleIdentifiers());

        User user = new User();
        user.setName(invitation.getName());
        user.setPhone(invitation.getPhone());
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setStatus(UserStatus.WORKING);
        roles.forEach(user::addRole);

        User saved = userRepository.save(user);
        invitations.delete(invitation);
        return ApiResponse.success(GetUserResponse.fromEntity(saved), "Account created successfully");
    }

    private void assertPhoneAvailable(String phone) {
        if (userRepository.existsByPhone(phone)) {
            throw new UserAlreadyExistsException("Phone number already exists");
        }
    }

    private List<Role> requireRoles(Set<UUID> roleIds) {
        if (roleIds == null || roleIds.isEmpty()) {
            throw new IllegalArgumentException("Phải chọn ít nhất một vai trò.");
        }
        List<Role> roles = roleRepository.findAllById(roleIds);
        if (roles.size() != roleIds.size()) {
            throw new RoleNotExistsException("Vai trò trong lời mời không còn tồn tại.");
        }
        return roles;
    }

    private void assertUnexpired(StaffInvitation invitation) {
        if (!Instant.now().isBefore(invitation.getExpiresAt())) {
            throw new InvitationTokenExpiredException("Invitation link has expired");
        }
    }

    private static InvalidInvitationTokenException invalidLink() {
        return new InvalidInvitationTokenException("Invalid or already used invitation token");
    }

    private static String hash(String token) {
        if (token == null || token.isBlank()) throw invalidLink();
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(token.strip().getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 unavailable", ex);
        }
    }
}
