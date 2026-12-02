package cbms_backend.customerportal.service;

import cbms_backend.core.exception.OrderNotExistsException;
import cbms_backend.core.util.ApiResponse;
import cbms_backend.customerportal.dto.CustomerCurtainResponse;
import cbms_backend.customerportal.dto.CustomerOrderPriceResponse;
import cbms_backend.customerportal.dto.CustomerOrderResponse;
import cbms_backend.customerportal.dto.PriceStatus;
import cbms_backend.invoice.entity.Invoice;
import cbms_backend.invoice.repository.InvoiceRepository;
import cbms_backend.order.entity.Order;
import cbms_backend.order.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class CustomerPortalServiceImplement implements CustomerPortalService {

    private final OrderRepository orderRepository;
    private final InvoiceRepository invoiceRepository;

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<List<CustomerOrderResponse>> lookupOrdersByPhone(String phone, int page, int size) {
        if (page < 0) {
            throw new IllegalArgumentException("Page index must not be less than zero");
        }
        if (size < 1 || size > 100) {
            throw new IllegalArgumentException("Page size must be between 1 and 100");
        }

        Pageable pageable = PageRequest.of(page, size);
        List<Order> orders = orderRepository.findByCustomerPhoneOrderByCreatedAtDesc(phone, pageable);

        List<CustomerOrderResponse> responseList = orders.stream()
                .map(this::mapToCustomerOrderResponse)
                .toList();

        return ApiResponse.success(responseList, "Orders retrieved successfully");
    }

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<CustomerOrderResponse> lookupOrderByIdAndPhone(UUID orderId, String phone) {
        Order order = orderRepository.findByIdAndCustomerPhone(orderId, phone)
                .orElseThrow(() -> new OrderNotExistsException("Order does not exist"));

        return ApiResponse.success(mapToCustomerOrderResponse(order), "Order retrieved successfully");
    }

    private CustomerOrderResponse mapToCustomerOrderResponse(Order order) {
        List<CustomerCurtainResponse> curtains = order.getCurtains() == null
                ? List.of()
                : order.getCurtains().stream()
                .map(c -> new CustomerCurtainResponse(c.getId(), c.getWidth(), c.getHeight()))
                .toList();

        Optional<Invoice> invoiceOpt = invoiceRepository.findByOrderId(order.getId());
        PriceStatus priceStatus = invoiceOpt.isPresent() ? PriceStatus.ISSUED : PriceStatus.UNAVAILABLE;
        CustomerOrderPriceResponse price = invoiceOpt
                .map(inv -> new CustomerOrderPriceResponse(
                        inv.getId(),
                        inv.getSubtotal(),
                        inv.getTaxRate(),
                        inv.getDiscount(),
                        inv.getTotal(),
                        inv.getIssuedAt()
                ))
                .orElse(null);

        return new CustomerOrderResponse(
                order.getId(),
                order.getStatus(),
                order.getCreatedAt(),
                curtains,
                priceStatus,
                price
        );
    }
}
