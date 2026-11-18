package cbms_backend.auth;

import cbms_backend.auth.config.SessionCookieConfig;
import jakarta.servlet.SessionTrackingMode;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockServletContext;
import java.util.Set;
import static org.junit.jupiter.api.Assertions.*;

class SessionCookieConfigTest {
    @Test void usesHttpOnlySameSiteSessionCookiesWithoutUrlTracking() throws Exception {
        var context = new MockServletContext();
        new SessionCookieConfig().sessionCookies(false).onStartup(context);
        assertTrue(context.getSessionCookieConfig().isHttpOnly());
        assertEquals("Lax", context.getSessionCookieConfig().getAttribute("SameSite"));
        assertFalse(context.getSessionCookieConfig().isSecure());
        assertEquals(Set.of(SessionTrackingMode.COOKIE), context.getEffectiveSessionTrackingModes());
    }

    @Test void supportsSecureCookiesForHttpsDeployment() throws Exception {
        var context = new MockServletContext();
        new SessionCookieConfig().sessionCookies(true).onStartup(context);
        assertTrue(context.getSessionCookieConfig().isSecure());
    }
}
