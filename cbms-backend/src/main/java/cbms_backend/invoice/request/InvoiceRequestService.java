package cbms_backend.invoice.request;

import cbms_backend.core.exception.OrderNotExistsException;
import cbms_backend.core.util.ApiResponse;
import cbms_backend.invoice.entity.Invoice;
import cbms_backend.invoice.repository.InvoiceRepository;
import cbms_backend.order.entity.Order;
import cbms_backend.order.entity.OrderStatus;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class InvoiceRequestService {
    private final InvoiceRequestRepository requestRepository;
    private final InvoiceRequestOrderRepository orderRepository;
    private final InvoiceRepository invoiceRepository;

    @Transactional
    public ApiResponse<InvoiceRequestResponse> submit(UUID orderId, String phone) {
        Order order = orderRepository.findOwnedOrderForUpdate(orderId, phone)
                .orElseThrow(() -> new OrderNotExistsException("Order does not exist"));
        InvoiceRequest existing = requestRepository.findByOrderId(orderId).orElse(null);
        Invoice invoice = invoiceRepository.findByOrderId(orderId).orElse(null);
        if (invoice != null || existing != null) {
            return ApiResponse.success(response(orderId, existing, invoice));
        }
        if (order.getStatus() != OrderStatus.COMPLETED) {
            throw new IllegalArgumentException("Invoice requests require a completed order");
        }
        InvoiceRequest request = new InvoiceRequest();
        request.setOrder(order);
        return ApiResponse.success(response(orderId, requestRepository.save(request), null),
                "Invoice request received");
    }

    @Transactional(readOnly = true)
    public ApiResponse<InvoiceRequestResponse> getStatus(UUID orderId, String phone) {
        orderRepository.findByIdAndCustomerPhone(orderId, phone)
                .orElseThrow(() -> new OrderNotExistsException("Order does not exist"));
        return ApiResponse.success(response(orderId,
                requestRepository.findByOrderId(orderId).orElse(null),
                invoiceRepository.findByOrderId(orderId).orElse(null)));
    }

    @Transactional(readOnly = true)
    public ApiResponse<Page<InvoiceRequestResponse>> list(int page, int size) {
        if (page < 0 || size < 1 || size > 100) {
            throw new IllegalArgumentException("Page must be nonnegative and size must be between 1 and 100");
        }
        return ApiResponse.success(requestRepository.findAllByOrderByRequestedAtAsc(PageRequest.of(page, size))
                .map(request -> response(request.getOrder().getId(), request,
                        invoiceRepository.findByOrderId(request.getOrder().getId()).orElse(null))));
    }

    private InvoiceRequestResponse response(UUID orderId, InvoiceRequest request, Invoice invoice) {
        return new InvoiceRequestResponse(request == null ? null : request.getId(), orderId,
                request == null ? null : request.getRequestedAt(),
                invoice != null ? InvoiceRequestResponse.Status.ISSUED
                        : request != null ? InvoiceRequestResponse.Status.PENDING
                        : InvoiceRequestResponse.Status.NOT_REQUESTED,
                invoice == null ? null : invoice.getId());
    }

    @Transactional(readOnly = true)
    public ApiResponse<Long> countPending() {
        return ApiResponse.success(requestRepository.countPending());
    }
}
