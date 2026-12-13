package cbms_backend.auth.service;

import cbms_backend.core.exception.InvalidUserCredentialsException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

public final class ActiveStaffFilter extends OncePerRequestFilter {
    private final SessionAuthService sessions;

    public ActiveStaffFilter(SessionAuthService sessions) {
        this.sessions = sessions;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.isAuthenticated()
                && !(authentication instanceof AnonymousAuthenticationToken)) {
            try {
                if (!(authentication.getPrincipal() instanceof StaffAccess previous)) {
                    throw new InvalidUserCredentialsException("Phiên đăng nhập đã hết hạn.");
                }
                var user = sessions.currentUser(previous.id());
                if (user.sessionVersion() != previous.user().sessionVersion()) {
                    throw new InvalidUserCredentialsException("Phiên đăng nhập đã hết hạn.");
                }
                var context = SecurityContextHolder.createEmptyContext();
                context.setAuthentication(new StaffAccess(user).authentication());
                SecurityContextHolder.setContext(context);
            } catch (InvalidUserCredentialsException ex) {
                var session = request.getSession(false);
                if (session != null) session.invalidate();
                SecurityContextHolder.clearContext();
            }
        }
        chain.doFilter(request, response);
    }
}
