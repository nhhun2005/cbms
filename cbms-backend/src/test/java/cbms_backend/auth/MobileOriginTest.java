package cbms_backend.auth;

import cbms_backend.core.config.SecurityConfig;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

import static org.junit.jupiter.api.Assertions.*;

class MobileOriginTest {
    @Test void allowsOnlyLocalAndConfiguredTailscaleOrigins() {
        var cors = new SecurityConfig("100.64.0.1").corsConfigurationSource()
                .getCorsConfiguration(new MockHttpServletRequest("GET", "/api/v1/auth/me"));
        assertNotNull(cors);
        assertTrue(cors.getAllowCredentials());
        for (String origin : new String[]{"http://localhost:4200", "http://100.64.0.1:4200"}) {
            assertEquals(origin, cors.checkOrigin(origin));
        }
        assertNull(cors.checkOrigin("http://100.64.0.2:4200"));
        assertNull(cors.checkOrigin("http://100.64.0.1.invalid:4200"));
        assertNull(cors.checkOrigin("http://100.64.0.1:8080"));
        for (String ip : new String[]{"0.0.0.0", "100.63.0.1", "100.128.0.1", "100.64.0.256", "100.64.0.1:80"}) {
            assertThrows(IllegalArgumentException.class, () -> new SecurityConfig(ip));
        }
    }
}
