package cbms_backend.core.config;

import cbms_backend.auth.service.ActiveStaffFilter;
import cbms_backend.auth.service.SessionAuthService;
import cbms_backend.auth.service.StaffAccess;
import org.apache.catalina.connector.Connector;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.tomcat.servlet.TomcatServletWebServerFactory;
import org.springframework.boot.web.server.WebServerFactoryCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.authorization.AuthorizationManager;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.security.web.access.intercept.RequestAuthorizationContext;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.OrRequestMatcher;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import jakarta.servlet.http.HttpServletResponse;
import java.util.List;
import java.util.function.Predicate;

import static org.springframework.http.HttpMethod.*;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {
    private final String tailscaleIp;

    public SecurityConfig(@Value("${cbms.tailscale.ip:}") String tailscaleIp) {
        if (!tailscaleIp.isEmpty() && !isTailscaleIp(tailscaleIp)) {
            throw new IllegalArgumentException("Expected a Tailscale IPv4 address");
        }
        this.tailscaleIp = tailscaleIp;
    }

    private static boolean isTailscaleIp(String ip) {
        if (!ip.matches("100(?:[.](?:0|[1-9][0-9]{0,2})){3}")) return false;
        String[] parts = ip.split("[.]");
        int second = Integer.parseInt(parts[1]);
        return second >= 64 && second <= 127
                && Integer.parseInt(parts[2]) <= 255 && Integer.parseInt(parts[3]) <= 255;
    }

    @Bean
    public WebServerFactoryCustomizer<TomcatServletWebServerFactory> localNetwork() {
        return factory -> {
            if (tailscaleIp.isEmpty()) return;
            // Keep the desktop proxy on loopback without exposing the API on every LAN interface.
            factory.setAddress(java.net.InetAddress.getLoopbackAddress());
            Connector tailnet = new Connector();
            tailnet.setPort(factory.getPort());
            if (!tailnet.setProperty("address", tailscaleIp)) {
                throw new IllegalStateException("Cannot bind the Tailscale connector");
            }
            factory.addAdditionalConnectors(tailnet);
        };
    }

    private static final String API = "/api/v1";
    private static final PathPatternRequestMatcher.Builder PATHS = PathPatternRequestMatcher.withDefaults();
    private static final OrRequestMatcher PUBLIC_WRITES = new OrRequestMatcher(
            PATHS.matcher(POST, API + "/public/orders/lookup"),
            PATHS.matcher(POST, API + "/public/orders/lookup/page"),
            PATHS.matcher(POST, API + "/public/orders/{id}/lookup"),
            PATHS.matcher(POST, API + "/public/orders/{id}/invoice-request"),
            PATHS.matcher(POST, API + "/public/orders/{id}/invoice-request/lookup"),
            PATHS.matcher(POST, API + "/invitations/accept"));
    private static final Predicate<StaffAccess> MANAGER = StaffAccess::managesOrders;
    private static final Predicate<StaffAccess> OWNER = StaffAccess::isOwner;
    private static final Predicate<StaffAccess> STAFF = StaffAccess::isKnown;
    private static final Predicate<StaffAccess> INVENTORY = staff -> staff.managesOrders() || staff.isSewer();

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(List.of("http://localhost:4200", "http://127.0.0.1:4200"));
        if (!tailscaleIp.isEmpty()) configuration.addAllowedOrigin("http://" + tailscaleIp + ":4200");
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("*"));
        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, SessionAuthService sessions) throws Exception {
        return http
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .csrf(csrf -> csrf.ignoringRequestMatchers(PUBLIC_WRITES)
                        .csrfTokenRepository(new CookieCsrfTokenRepository())
                        .csrfTokenRequestHandler(new CsrfTokenRequestAttributeHandler()))
                .requestCache(cache -> cache.disable())
                .logout(logout -> logout.disable())
                .addFilterBefore(new ActiveStaffFilter(sessions), AuthorizationFilter.class)
                .exceptionHandling(errors -> errors
                        .authenticationEntryPoint((request, response, error) -> response.setStatus(HttpServletResponse.SC_UNAUTHORIZED))
                        .accessDeniedHandler((request, response, error) -> response.setStatus(HttpServletResponse.SC_FORBIDDEN)))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(PUBLIC_WRITES).permitAll()
                        .requestMatchers(PATHS.matcher(GET, API + "/auth/csrf"),
                                PATHS.matcher(POST, API + "/auth/login"),
                                PATHS.matcher(GET, API + "/invitations/verify")).permitAll()
                        .requestMatchers(PATHS.matcher(GET, API + "/auth/me"),
                                PATHS.matcher(POST, API + "/auth/logout"),
                                PATHS.matcher(PATCH, API + "/auth/me/name")).authenticated()
                        .requestMatchers(read("/customers")).access(permission("READ_CUSTOMERS", MANAGER))
                        .requestMatchers(group("/customers")).access(permission("WRITE_CUSTOMERS", MANAGER))
                        .requestMatchers(readAt("/orders/{id}/assignments"),
                                readAt("/orders/assignments/page"), readAt("/orders/assignments/employees"),
                                readAt("/orders/billable"),
                                readAt("/orders/{id}/deletable"),
                                readAt("/orders/assignments/user/{userId}"))
                                .access(permission("READ_ORDERS", MANAGER))
                        .requestMatchers(read("/orders"), read("/curtains")).access(permission("READ_ORDERS", STAFF))
                        .requestMatchers(PATHS.matcher(PATCH, API + "/orders/{id}/status")).access(permission("WRITE_ORDERS", STAFF))
                        .requestMatchers(group("/orders"), group("/curtains")).access(permission("WRITE_ORDERS", MANAGER))
                        .requestMatchers(read("/materials"), read("/stock-movements")).access(permission("READ_INVENTORY", INVENTORY))
                        .requestMatchers(PATHS.matcher(POST, API + "/stock-movements/out")).access(permission("WRITE_INVENTORY", INVENTORY))
                        .requestMatchers(group("/materials"), group("/stock-movements")).access(permission("WRITE_INVENTORY", MANAGER))
                        .requestMatchers(read("/suppliers")).access(permission("READ_SUPPLIERS", MANAGER))
                        .requestMatchers(group("/suppliers")).access(permission("WRITE_SUPPLIERS", MANAGER))
                        .requestMatchers(read("/invoices"), readAt("/invoice-requests"),
                                readAt("/invoice-requests/pending-count"))
                                .access(permission("READ_INVOICES", MANAGER))
                        .requestMatchers(group("/invoices")).access(permission("WRITE_INVOICES", MANAGER))
                        .requestMatchers(readAt("/users/assignable"), readAt("/users/assignable/page")).access(permission("READ_EMPLOYEES", MANAGER))
                        .requestMatchers(readAt("/users/role-options"), readAt("/users/role-options/page")).access((authentication, context) ->
                                new AuthorizationDecision(authentication.get().getPrincipal() instanceof StaffAccess staff
                                        && staff.isOwner() && (staff.has("WRITE_EMPLOYEES") || staff.has("WRITE_ACCESS_CONTROL"))))
                        .requestMatchers(readAt("/users/{id}/roles"), readAt("/users/{id}/roles/page")).access(permission("READ_ACCESS_CONTROL", OWNER))
                        .requestMatchers(PATHS.matcher(POST, API + "/users/{id}/roles"),
                                PATHS.matcher(POST, API + "/users/{id}/roles/{roleId}"),
                                PATHS.matcher(DELETE, API + "/users/{id}/roles/{roleId}"))
                                .access(permission("WRITE_ACCESS_CONTROL", OWNER))
                        .requestMatchers(read("/users")).access(permission("READ_EMPLOYEES", OWNER))
                        .requestMatchers(group("/users"), PATHS.matcher(POST, API + "/invitations"))
                                .access(permission("WRITE_EMPLOYEES", OWNER))
                        .requestMatchers(read("/roles"), read("/permissions")).access(permission("READ_ACCESS_CONTROL", OWNER))
                        .requestMatchers(group("/roles"), group("/permissions")).access(permission("WRITE_ACCESS_CONTROL", OWNER))
                        .requestMatchers(read("/statistics")).access(permission("READ_STATISTICS", OWNER))
                        .anyRequest().denyAll())
                .build();
    }

    private static OrRequestMatcher read(String group) {
        return readAt(group + "/**");
    }

    private static OrRequestMatcher readAt(String path) {
        return new OrRequestMatcher(PATHS.matcher(GET, API + path), PATHS.matcher(HEAD, API + path));
    }

    private static OrRequestMatcher group(String path) {
        String pattern = API + path + "/**";
        return new OrRequestMatcher(PATHS.matcher(POST, pattern), PATHS.matcher(PUT, pattern),
                PATHS.matcher(PATCH, pattern), PATHS.matcher(DELETE, pattern));
    }

    private static AuthorizationManager<RequestAuthorizationContext> permission(
            String permission, Predicate<StaffAccess> scope) {
        return (authentication, context) -> new AuthorizationDecision(
                authentication.get().getPrincipal() instanceof StaffAccess staff
                        && staff.has(permission) && scope.test(staff));
    }
}
