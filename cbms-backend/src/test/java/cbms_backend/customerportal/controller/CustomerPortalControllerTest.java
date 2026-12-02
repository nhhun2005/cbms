package cbms_backend.customerportal.controller;

import cbms_backend.core.exception.GlobalExceptionHandler;
import cbms_backend.core.exception.OrderNotExistsException;
import cbms_backend.core.util.ApiResponse;
import cbms_backend.customerportal.dto.*;
import cbms_backend.customerportal.service.CustomerPortalService;
import cbms_backend.order.entity.OrderStatus;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.hamcrest.Matchers.*;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class CustomerPortalControllerTest {

    private MockMvc mockMvc;

    @Mock
    private CustomerPortalService customerPortalService;

    @InjectMocks
    private CustomerPortalController customerPortalController;

    private final String validPhone = "0987654321";
    private final UUID orderId = UUID.randomUUID();

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(customerPortalController)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    @DisplayName("POST /api/v1/public/orders/lookup returns 200 and Cache-Control: no-store for valid phone")
    void lookupOrders_validPhone_shouldReturn200AndNoStoreHeader() throws Exception {
        CustomerOrderResponse responseDto = new CustomerOrderResponse(
                orderId,
                OrderStatus.ORDERED,
                Instant.parse("2026-11-06T00:00:00Z"),
                List.of(new CustomerCurtainResponse(UUID.randomUUID(), 2.0, 3.0)),
                PriceStatus.UNAVAILABLE,
                null
        );

        when(customerPortalService.lookupOrdersByPhone(eq(validPhone), eq(0), eq(20)))
                .thenReturn(ApiResponse.success(List.of(responseDto), "Orders retrieved successfully"));

        mockMvc.perform(post("/api/v1/public/orders/lookup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "phone": "%s"
                                }
                                """.formatted(validPhone)))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "no-store"))
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].id", is(orderId.toString())))
                .andExpect(jsonPath("$.data[0].status", is("ORDERED")))
                .andExpect(jsonPath("$.data[0].priceStatusLabel", is("Chưa được tính")))
                .andExpect(jsonPath("$.message", is("Orders retrieved successfully")));

        verify(customerPortalService).lookupOrdersByPhone(validPhone, 0, 20);
    }

    @Test
    @DisplayName("POST /api/v1/public/orders/lookup passes custom page and size params to service")
    void lookupOrders_customPageAndSize_shouldPassToService() throws Exception {
        when(customerPortalService.lookupOrdersByPhone(eq(validPhone), eq(2), eq(10)))
                .thenReturn(ApiResponse.success(List.of(), "Orders retrieved successfully"));

        mockMvc.perform(post("/api/v1/public/orders/lookup?page=2&size=10")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "phone": "%s"
                                }
                                """.formatted(validPhone)))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "no-store"))
                .andExpect(jsonPath("$.data", hasSize(0)));

        verify(customerPortalService).lookupOrdersByPhone(validPhone, 2, 10);
    }

    @Test
    @DisplayName("POST /api/v1/public/orders/lookup returns 200 with empty list when no matches found")
    void lookupOrders_noMatches_shouldReturn200EmptyListAndNoStore() throws Exception {
        when(customerPortalService.lookupOrdersByPhone(eq(validPhone), anyInt(), anyInt()))
                .thenReturn(ApiResponse.success(List.of(), "Orders retrieved successfully"));

        mockMvc.perform(post("/api/v1/public/orders/lookup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "phone": "%s"
                                }
                                """.formatted(validPhone)))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "no-store"))
                .andExpect(jsonPath("$.data", is(empty())));
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "",             // blank
            "   ",          // spaces
            "1987654321",   // non-zero start digit
            "098765432",    // 9 digits
            "09876543210",  // 11 digits
            "098765432a",   // alphanumeric
            "+84987654321"  // international format (must be local 0[0-9]{9})
    })
    @DisplayName("POST /api/v1/public/orders/lookup returns 400 for invalid phone numbers")
    void lookupOrders_invalidPhone_shouldReturn400(String invalidPhone) throws Exception {
        mockMvc.perform(post("/api/v1/public/orders/lookup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "phone": "%s"
                                }
                                """.formatted(invalidPhone)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", notNullValue()));
    }

    @Test
    @DisplayName("POST /api/v1/public/orders/lookup returns 400 when service throws IllegalArgumentException for page/size")
    void lookupOrders_serviceIllegalArgumentException_shouldReturn400() throws Exception {
        when(customerPortalService.lookupOrdersByPhone(eq(validPhone), eq(-1), eq(20)))
                .thenThrow(new IllegalArgumentException("Page index must not be less than zero"));

        mockMvc.perform(post("/api/v1/public/orders/lookup?page=-1&size=20")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "phone": "%s"
                                }
                                """.formatted(validPhone)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", is("Page index must not be less than zero")));
    }

    @Test
    @DisplayName("POST /api/v1/public/orders/{id}/lookup returns 200 with ISSUED price when invoice exists")
    void lookupOrderById_withIssuedPrice_shouldReturn200AndFullPriceDetails() throws Exception {
        UUID invoiceId = UUID.randomUUID();

        CustomerOrderPriceResponse price = new CustomerOrderPriceResponse(
                invoiceId,
                1500000.0,
                10.0,
                0.0,
                1650000.0,
                Instant.parse("2026-11-06T02:00:00Z")
        );

        CustomerOrderResponse response = new CustomerOrderResponse(
                orderId,
                OrderStatus.SEWING,
                Instant.parse("2026-11-06T01:00:00Z"),
                List.of(new CustomerCurtainResponse(UUID.randomUUID(), 1.8, 2.4)),
                PriceStatus.ISSUED,
                price
        );

        when(customerPortalService.lookupOrderByIdAndPhone(orderId, validPhone))
                .thenReturn(ApiResponse.success(response, "Order retrieved successfully"));

        mockMvc.perform(post("/api/v1/public/orders/{id}/lookup", orderId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "phone": "%s"
                                }
                                """.formatted(validPhone)))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "no-store"))
                .andExpect(jsonPath("$.data.id", is(orderId.toString())))
                .andExpect(jsonPath("$.data.status", is("SEWING")))
                .andExpect(jsonPath("$.data.curtains", hasSize(1)))
                .andExpect(jsonPath("$.data.curtains[0].width", is(1.8)))
                .andExpect(jsonPath("$.data.curtains[0].height", is(2.4)))
                .andExpect(jsonPath("$.data.priceStatus", is("ISSUED")))
                .andExpect(jsonPath("$.data.price.id", is(invoiceId.toString())))
                .andExpect(jsonPath("$.data.price.subtotal", is(1500000.0)))
                .andExpect(jsonPath("$.data.price.taxRate", is(10.0)))
                .andExpect(jsonPath("$.data.price.discount", is(0.0)))
                .andExpect(jsonPath("$.data.price.total", is(1650000.0)));
    }

    @Test
    @DisplayName("POST /api/v1/public/orders/{id}/lookup returns 200 with UNAVAILABLE priceStatus and null price when no invoice")
    void lookupOrderById_withoutPrice_shouldReturnUnavailableAndNullPrice() throws Exception {
        CustomerOrderResponse response = new CustomerOrderResponse(
                orderId,
                OrderStatus.ORDERED,
                Instant.parse("2026-11-06T01:00:00Z"),
                List.of(),
                PriceStatus.UNAVAILABLE,
                null
        );

        when(customerPortalService.lookupOrderByIdAndPhone(orderId, validPhone))
                .thenReturn(ApiResponse.success(response, "Order retrieved successfully"));

        mockMvc.perform(post("/api/v1/public/orders/{id}/lookup", orderId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "phone": "%s"
                                }
                                """.formatted(validPhone)))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "no-store"))
                .andExpect(jsonPath("$.data.priceStatus", is("UNAVAILABLE")))
                .andExpect(jsonPath("$.data.price", nullValue()));
    }

    @Test
    @DisplayName("Safe serialization: Response MUST NOT expose customer personal/address/contact, staff assignments, or material/cost")
    void lookupOrderById_safeSerialization_shouldNotExposeSensitiveData() throws Exception {
        CustomerOrderResponse response = new CustomerOrderResponse(
                orderId,
                OrderStatus.INSTALLING,
                Instant.parse("2026-11-06T01:00:00Z"),
                List.of(new CustomerCurtainResponse(UUID.randomUUID(), 1.5, 2.0)),
                PriceStatus.UNAVAILABLE,
                null
        );

        when(customerPortalService.lookupOrderByIdAndPhone(orderId, validPhone))
                .thenReturn(ApiResponse.success(response, "Order retrieved successfully"));

        mockMvc.perform(post("/api/v1/public/orders/{id}/lookup", orderId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "phone": "%s"
                                }
                                """.formatted(validPhone)))
                .andExpect(status().isOk())
                // Assert allowed fields are present
                .andExpect(jsonPath("$.data.id").exists())
                .andExpect(jsonPath("$.data.status").exists())
                .andExpect(jsonPath("$.data.createdAt").exists())
                .andExpect(jsonPath("$.data.curtains").exists())
                .andExpect(jsonPath("$.data.priceStatus").exists())
                // Assert sensitive/private fields DO NOT exist
                .andExpect(jsonPath("$.data.customer").doesNotExist())
                .andExpect(jsonPath("$.data.customerAddress").doesNotExist())
                .andExpect(jsonPath("$.data.phone").doesNotExist())
                .andExpect(jsonPath("$.data.name").doesNotExist())
                .andExpect(jsonPath("$.data.address").doesNotExist())
                .andExpect(jsonPath("$.data.assignments").doesNotExist())
                .andExpect(jsonPath("$.data.user").doesNotExist())
                .andExpect(jsonPath("$.data.materials").doesNotExist())
                .andExpect(jsonPath("$.data.material").doesNotExist())
                .andExpect(jsonPath("$.data.cost").doesNotExist())
                .andExpect(jsonPath("$.data.curtains[0].materials").doesNotExist());
    }

    @Test
    @DisplayName("POST /api/v1/public/orders/{id}/lookup returns 404 OrderNotExistsException when order not found")
    void lookupOrderById_nonexistentOrder_shouldReturn404() throws Exception {
        when(customerPortalService.lookupOrderByIdAndPhone(orderId, validPhone))
                .thenThrow(new OrderNotExistsException("Order does not exist"));

        mockMvc.perform(post("/api/v1/public/orders/{id}/lookup", orderId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "phone": "%s"
                                }
                                """.formatted(validPhone)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message", is("Order does not exist")));
    }

    @Test
    @DisplayName("Ownership check: cross-customer lookup returns same 404 OrderNotExistsException as nonexistent order")
    void lookupOrderById_crossCustomer_shouldReturn404SameAsNonexistent() throws Exception {
        String attackerPhone = "0911223344";

        when(customerPortalService.lookupOrderByIdAndPhone(orderId, attackerPhone))
                .thenThrow(new OrderNotExistsException("Order does not exist"));

        mockMvc.perform(post("/api/v1/public/orders/{id}/lookup", orderId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "phone": "%s"
                                }
                                """.formatted(attackerPhone)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message", is("Order does not exist")));
    }

    @Test
    @DisplayName("POST /api/v1/public/orders/{id}/lookup returns 400 for invalid phone")
    void lookupOrderById_invalidPhone_shouldReturn400() throws Exception {
        mockMvc.perform(post("/api/v1/public/orders/{id}/lookup", orderId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "phone": "invalid-phone"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", notNullValue()));
    }
}
