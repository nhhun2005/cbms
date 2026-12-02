package cbms_backend.customerportal.service;

import cbms_backend.core.util.ApiResponse;
import cbms_backend.customerportal.dto.CustomerOrderResponse;

import java.util.List;
import java.util.UUID;

public interface CustomerPortalService {
    ApiResponse<List<CustomerOrderResponse>> lookupOrdersByPhone(String phone, int page, int size);
    ApiResponse<CustomerOrderResponse> lookupOrderByIdAndPhone(UUID orderId, String phone);
}
