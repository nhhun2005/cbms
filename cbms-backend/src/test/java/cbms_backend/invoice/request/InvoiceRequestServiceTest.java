package cbms_backend.invoice.request;

import cbms_backend.core.exception.OrderNotExistsException;
import cbms_backend.invoice.entity.Invoice;
import cbms_backend.invoice.repository.InvoiceRepository;
import cbms_backend.order.entity.Order;
import cbms_backend.order.entity.OrderStatus;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class InvoiceRequestServiceTest {
    @Mock InvoiceRequestRepository requestRepository;
    @Mock InvoiceRequestOrderRepository orderRepository;
    @Mock InvoiceRepository invoiceRepository;
    @InjectMocks InvoiceRequestService service;
    final UUID orderId = UUID.randomUUID();
    final String phone = "0912345678";

    Order order(OrderStatus status) {
        Order order = new Order();
        order.setId(orderId);
        order.setStatus(status);
        return order;
    }

    @Test void createsPendingRequestWithoutIssuingInvoice() {
        when(orderRepository.findOwnedOrderForUpdate(orderId, phone)).thenReturn(Optional.of(order(OrderStatus.COMPLETED)));
        when(requestRepository.save(any())).thenAnswer(invocation -> {
            InvoiceRequest request = invocation.getArgument(0);
            request.setId(UUID.randomUUID());
            return request;
        });
        var result = service.submit(orderId, phone).getData();
        assertThat(result.status()).isEqualTo(InvoiceRequestResponse.Status.PENDING);
        assertThat(result.id()).isNotNull();
        assertThat(result.requestedAt()).isNotNull();
        assertThat(result.orderId()).isEqualTo(orderId);
        verify(invoiceRepository, never()).save(any());
    }

    @Test void repeatedSubmissionPreservesOriginalRequest() {
        when(orderRepository.findOwnedOrderForUpdate(orderId, phone)).thenReturn(Optional.of(order(OrderStatus.COMPLETED)));
        InvoiceRequest request = new InvoiceRequest();
        request.setId(UUID.randomUUID());
        when(requestRepository.findByOrderId(orderId)).thenReturn(Optional.of(request));
        var result = service.submit(orderId, phone).getData();
        assertThat(result.id()).isEqualTo(request.getId());
        assertThat(result.requestedAt()).isEqualTo(request.getRequestedAt());
        verify(requestRepository, never()).save(any());
    }

    @Test void existingInvoiceReturnsIssuedWithoutCreatingRequest() {
        when(orderRepository.findOwnedOrderForUpdate(orderId, phone)).thenReturn(Optional.of(order(OrderStatus.COMPLETED)));
        Invoice invoice = new Invoice();
        invoice.setId(UUID.randomUUID());
        when(invoiceRepository.findByOrderId(orderId)).thenReturn(Optional.of(invoice));
        var result = service.submit(orderId, phone).getData();
        assertThat(result.status()).isEqualTo(InvoiceRequestResponse.Status.ISSUED);
        assertThat(result.invoiceId()).isEqualTo(invoice.getId());
        verify(requestRepository, never()).save(any());
    }

    @Test void rejectsAllNonCompletedStatuses() {
        for (OrderStatus status : OrderStatus.values()) {
            if (status == OrderStatus.COMPLETED) continue;
            when(orderRepository.findOwnedOrderForUpdate(orderId, phone)).thenReturn(Optional.of(order(status)));
            assertThatThrownBy(() -> service.submit(orderId, phone)).isInstanceOf(IllegalArgumentException.class);
        }
        verify(requestRepository, never()).save(any());
    }

    @Test void wrongPhoneOrMissingOrderCannotSubmit() {
        assertThatThrownBy(() -> service.submit(orderId, phone)).isInstanceOf(OrderNotExistsException.class);
        verifyNoInteractions(requestRepository, invoiceRepository);
    }

    @Test void wrongPhoneOrMissingOrderCannotReadStatus() {
        assertThatThrownBy(() -> service.getStatus(orderId, phone)).isInstanceOf(OrderNotExistsException.class);
        verifyNoInteractions(requestRepository, invoiceRepository);
    }

    @Test void statusDistinguishesNotRequestedAndIssued() {
        when(orderRepository.findByIdAndCustomerPhone(orderId, phone)).thenReturn(Optional.of(order(OrderStatus.COMPLETED)));
        assertThat(service.getStatus(orderId, phone).getData().status()).isEqualTo(InvoiceRequestResponse.Status.NOT_REQUESTED);
        Invoice invoice = new Invoice();
        invoice.setId(UUID.randomUUID());
        when(invoiceRepository.findByOrderId(orderId)).thenReturn(Optional.of(invoice));
        assertThat(service.getStatus(orderId, phone).getData().status()).isEqualTo(InvoiceRequestResponse.Status.ISSUED);
    }

    @Test void queueDerivesIssuedStatus() {
        var issued = new InvoiceQueueItem(UUID.randomUUID(), orderId, null, UUID.randomUUID(), "An");
        var pending = new InvoiceQueueItem(UUID.randomUUID(), UUID.randomUUID(), null, null, "Bình");
        when(requestRepository.findQueue(PageRequest.of(0, 20)))
                .thenReturn(new PageImpl<>(List.of(issued, pending)));
        var queue = service.list(0, 20).getData().getContent();
        assertThat(queue.getFirst().getStatus()).isEqualTo(InvoiceRequestResponse.Status.ISSUED);
        assertThat(queue.getLast().getStatus()).isEqualTo(InvoiceRequestResponse.Status.PENDING);
        verifyNoInteractions(invoiceRepository);
    }

    @Test void rejectsUnboundedQueueRequests() {
        assertThatThrownBy(() -> service.list(-1, 20)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> service.list(0, 0)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> service.list(0, 101)).isInstanceOf(IllegalArgumentException.class);
        verifyNoInteractions(requestRepository);
    }
}
