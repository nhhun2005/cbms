package cbms_backend.auth.service;

import cbms_backend.auth.dto.LoginRequest;
import cbms_backend.auth.dto.SessionUserResponse;
import cbms_backend.core.exception.InvalidUserCredentialsException;
import cbms_backend.user.entity.User;
import cbms_backend.user.entity.UserStatus;
import cbms_backend.user.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.UUID;

@Service
public class SessionAuthService {
    private final UserRepository users;
    private final PasswordEncoder passwords;
    private final String dummyHash;

    public SessionAuthService(UserRepository users, PasswordEncoder passwords) {
        this.users = users;
        this.passwords = passwords;
        this.dummyHash = passwords.encode(UUID.randomUUID().toString());
    }

    @Transactional(readOnly = true)
    public SessionUserResponse login(LoginRequest request) {
        User user = users.findByPhone(request.phone()).orElse(null);
        boolean valid = passwords.matches(request.password(), user == null ? dummyHash : user.getPassword());
        if (!valid || user == null || user.getStatus() != UserStatus.WORKING) {
            throw new InvalidUserCredentialsException("Số điện thoại hoặc mật khẩu không hợp lệ.");
        }
        return SessionUserResponse.fromEntity(user);
    }

    @Transactional(readOnly = true)
    public SessionUserResponse currentUser(UUID id) {
        User user = users.findByIdWithRoles(id).orElseThrow(
                () -> new InvalidUserCredentialsException("Phiên đăng nhập đã hết hạn."));
        if (user.getStatus() != UserStatus.WORKING) {
            throw new InvalidUserCredentialsException("Phiên đăng nhập đã hết hạn.");
        }
        return SessionUserResponse.fromEntity(user);
    }
}
