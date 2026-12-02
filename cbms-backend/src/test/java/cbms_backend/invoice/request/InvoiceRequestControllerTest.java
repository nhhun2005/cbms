package cbms_backend.invoice.request;

import cbms_backend.core.exception.GlobalExceptionHandler;
import cbms_backend.core.exception.OrderNotExistsException;
import cbms_backend.core.util.ApiResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.Instant;
import java.util.UUID;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class InvoiceRequestControllerTest {
    @Mock InvoiceRequestService service;
    @InjectMocks InvoiceRequestController controller;
    MockMvc mvc;
    final UUID orderId = UUID.randomUUID();
    final String path = "/api/v1/public/orders/" + orderId + "/invoice-request";

    @BeforeEach void setup() {
        mvc = MockMvcBuilders.standaloneSetup(controller).setControllerAdvice(new GlobalExceptionHandler()).build();
    }

    @Test void submitReturnsPendingAndNoStore() throws Exception {
        when(service.submit(orderId, "0912345678")).thenReturn(ApiResponse.success(
                new InvoiceRequestResponse(UUID.randomUUID(), orderId, Instant.now(), InvoiceRequestResponse.Status.PENDING, null)));
        mvc.perform(post(path).contentType(MediaType.APPLICATION_JSON).content("{\"phone\":\"0912345678\"}"))
                .andExpect(status().isOk()).andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.data.status").value("PENDING"));
    }

    @Test void malformedPhonesAreRejectedBeforeService() throws Exception {
        for (String body : new String[]{"{}", "{\"phone\":null}", "{\"phone\":\"\"}", "{\"phone\":\"+84912345678\"}", "{\"phone\":\"09123456789\"}"}) {
            mvc.perform(post(path).contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isBadRequest());
        }
        verifyNoInteractions(service);
    }

    @Test void unknownOrderOrPhoneReturns404() throws Exception {
        when(service.submit(orderId, "0912345678")).thenThrow(new OrderNotExistsException("Order does not exist"));
        mvc.perform(post(path).contentType(MediaType.APPLICATION_JSON).content("{\"phone\":\"0912345678\"}"))
                .andExpect(status().isNotFound());
    }

    @Test void statusLookupReturnsNoStore() throws Exception {
        when(service.getStatus(orderId, "0912345678")).thenReturn(ApiResponse.success(
                new InvoiceRequestResponse(null, orderId, null, InvoiceRequestResponse.Status.NOT_REQUESTED, null)));
        mvc.perform(post(path + "/lookup").contentType(MediaType.APPLICATION_JSON).content("{\"phone\":\"0912345678\"}"))
                .andExpect(status().isOk()).andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.data.status").value("NOT_REQUESTED"));
    }
}
