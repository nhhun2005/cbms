package cbms_backend.auth.controller;

import cbms_backend.auth.dto.LoginRequest;
import cbms_backend.auth.dto.SessionUserResponse;
import cbms_backend.auth.service.SessionAuthService;
import cbms_backend.auth.service.StaffAccess;
import cbms_backend.user.dto.update_user.UpdateNameRequest;
import cbms_backend.user.service.UserService;
import cbms_backend.core.util.ApiResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class SessionAuthController {
    private final SessionAuthService service;
    private final UserService users;
    private final HttpSessionSecurityContextRepository contexts = new HttpSessionSecurityContextRepository();

    public record CsrfResponse(String token, String headerName) {}

    @GetMapping("/csrf")
    public ResponseEntity<ApiResponse<CsrfResponse>> csrf(CsrfToken token) {
        return noStore(ApiResponse.success(new CsrfResponse(token.getToken(), token.getHeaderName())));
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<SessionUserResponse>> login(@Valid @RequestBody LoginRequest body,
            HttpServletRequest request, HttpServletResponse response) {
        SessionUserResponse user = service.login(body);
        if (request.getSession(false) != null) request.changeSessionId();
        request.getSession(true).setMaxInactiveInterval(1800);
        var authentication = new StaffAccess(user).authentication();
        var context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        contexts.saveContext(context, request, response);
        return noStore(ApiResponse.success(user, "Đăng nhập thành công."));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<SessionUserResponse>> me(Authentication authentication) {
        return noStore(ApiResponse.success(StaffAccess.require(authentication).user()));
    }

    @PatchMapping("/me/name")
    public ResponseEntity<ApiResponse<Void>> updateOwnName(Authentication authentication,
            @Valid @RequestBody UpdateNameRequest body) {
        return noStore(users.updateName(StaffAccess.require(authentication).id(), body));
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout(HttpServletRequest request) {
        if (request.getSession(false) != null) request.getSession(false).invalidate();
        SecurityContextHolder.clearContext();
        return noStore(ApiResponse.success("Đã đăng xuất."));
    }

    private static <T> ResponseEntity<ApiResponse<T>> noStore(ApiResponse<T> body) {
        return ResponseEntity.ok().cacheControl(org.springframework.http.CacheControl.noStore()).body(body);
    }
}
