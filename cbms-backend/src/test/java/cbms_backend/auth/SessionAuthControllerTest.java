package cbms_backend.auth;

import cbms_backend.auth.controller.SessionAuthController;
import cbms_backend.auth.dto.LoginRequest;
import cbms_backend.auth.dto.SessionUserResponse;
import cbms_backend.auth.service.SessionAuthService;
import cbms_backend.core.config.SecurityConfig;
import cbms_backend.core.exception.GlobalExceptionHandler;
import cbms_backend.core.exception.InvalidUserCredentialsException;
import cbms_backend.user.entity.UserStatus;
import org.junit.jupiter.api.*;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.mock.web.MockServletContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.support.AnnotationConfigWebApplicationContext;
import org.springframework.web.servlet.config.annotation.EnableWebMvc;
import java.util.Set;
import java.util.UUID;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class SessionAuthControllerTest {
    private AnnotationConfigWebApplicationContext context;
    private MockMvc mvc;
    private SessionAuthService service;
    private final UUID id = UUID.randomUUID();
    private final String body = "{\"phone\":\"0901234567\",\"password\":\"test-pass\"}";

    @Configuration @EnableWebMvc
    static class TestConfig {
        @Bean SessionAuthService service() { return mock(SessionAuthService.class); }
        @Bean SessionAuthController controller(SessionAuthService service) { return new SessionAuthController(service); }
        @Bean GlobalExceptionHandler errors() { return new GlobalExceptionHandler(); }
    }

    @BeforeEach void setup() {
        context = new AnnotationConfigWebApplicationContext();
        context.setServletContext(new MockServletContext());
        context.register(TestConfig.class, SecurityConfig.class); context.refresh();
        service = context.getBean(SessionAuthService.class);
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        var user = new SessionUserResponse(id, "Kiểm thử", "0901234567", UserStatus.WORKING, Set.of("SEWER"), Set.of());
        when(service.login(any(LoginRequest.class))).thenReturn(user);
        when(service.currentUser(id)).thenReturn(user);
    }
    @AfterEach void cleanup() { context.close(); }

    @Test void csrfEndpointIssuesTokenAndAuthMutationsRequireIt() throws Exception {
        mvc.perform(get("/api/v1/auth/csrf")).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.token").isNotEmpty()).andExpect(cookie().exists("XSRF-TOKEN"))
                .andExpect(header().string("Cache-Control", "no-store"));
        mvc.perform(post("/api/v1/auth/login").contentType("application/json").content(body)).andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/auth/logout")).andExpect(status().isForbidden());
        verify(service, never()).login(any());
    }

    @Test void loginRotatesSessionAndMeAndLogoutUseRealSession() throws Exception {
        var old = new MockHttpSession(); var previousId = old.getId();
        var result = mvc.perform(post("/api/v1/auth/login").session(old).with(csrf().asHeader())
                        .contentType("application/json").content(body))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.id").value(id.toString()))
                .andExpect(jsonPath("$.data.password").doesNotExist()).andReturn();
        var session = (MockHttpSession) result.getRequest().getSession(false);
        assertNotNull(session); assertNotEquals(previousId, session.getId());
        assertEquals(1800, session.getMaxInactiveInterval());
        mvc.perform(get("/api/v1/auth/me").session(session)).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(id.toString()));
        mvc.perform(post("/api/v1/auth/logout").session(session).with(csrf().asHeader())).andExpect(status().isOk());
        assertTrue(session.isInvalid());
        mvc.perform(get("/api/v1/auth/me")).andExpect(status().isUnauthorized());
    }

    @Test void invalidCredentialsAndMalformedInputCreateNoSession() throws Exception {
        when(service.login(any())).thenThrow(new InvalidUserCredentialsException("Thông tin không hợp lệ."));
        var result = mvc.perform(post("/api/v1/auth/login").with(csrf().asHeader())
                        .contentType("application/json").content(body)).andExpect(status().isUnauthorized()).andReturn();
        assertNull(result.getRequest().getSession(false));
        mvc.perform(post("/api/v1/auth/login").with(csrf().asHeader()).contentType("application/json")
                        .content("{\"phone\":\"invalid\",\"password\":\"x\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test void disabledUserInvalidatesPreviouslyAuthenticatedSession() throws Exception {
        var result = mvc.perform(post("/api/v1/auth/login").with(csrf().asHeader())
                        .contentType("application/json").content(body)).andExpect(status().isOk()).andReturn();
        var session = (MockHttpSession) result.getRequest().getSession(false);
        when(service.currentUser(id)).thenThrow(new InvalidUserCredentialsException("expired"));
        mvc.perform(get("/api/v1/auth/me").session(session)).andExpect(status().isUnauthorized());
        assertTrue(session.isInvalid());
    }

    @Test void permitAllIsPreservedForOtherEndpoints() throws Exception {
        // A 404 (rather than an authentication/CSRF rejection) proves the existing open policy remains.
        mvc.perform(post("/api/v1/other-feature").contentType("application/json").content("{}"))
                .andExpect(status().isNotFound());
    }
}
