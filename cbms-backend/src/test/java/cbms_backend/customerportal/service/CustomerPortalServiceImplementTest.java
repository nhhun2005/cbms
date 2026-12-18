package cbms_backend.customerportal.service;

import cbms_backend.core.exception.OrderNotExistsException;
import cbms_backend.core.util.ApiResponse;
import cbms_backend.customer.entity.CustomerInformation;
import cbms_backend.customerportal.dto.CustomerOrderResponse;
import cbms_backend.customerportal.dto.PriceStatus;
import cbms_backend.invoice.entity.Invoice;
import cbms_backend.invoice.repository.InvoiceRepository;
import cbms_backend.order.entity.Curtain;
import cbms_backend.order.entity.Order;
import cbms_backend.order.entity.OrderStatus;
import cbms_backend.order.repository.OrderRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CustomerPortalServiceImplementTest {

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private InvoiceRepository invoiceRepository;

    @InjectMocks
    private CustomerPortalServiceImplement customerPortalService;

    private final String testPhone = "0987654321";
    private UUID orderId;
    private Order order;
    private CustomerInformation customer;

    @BeforeEach
    void setUp() {
        orderId = UUID.randomUUID();

        customer = new CustomerInformation();
        customer.setId(UUID.randomUUID());
        customer.setName("Nguyen Van A");
        customer.setPhone(testPhone);

        order = new Order();
        order.setId(orderId);
        order.setCustomer(customer);
        order.setStatus(OrderStatus.ORDERED);
        order.setCreatedAt(Instant.parse("2026-11-06T00:00:00Z"));

        Curtain curtain = new Curtain();
        curtain.setId(UUID.randomUUID());
        curtain.setWidth(2.5);
        curtain.setHeight(3.0);
        order.addCurtain(curtain);
    }

    @Test
    @DisplayName("lookupOrdersByPhone should return list of orders with ISSUED price when invoice exists")
    void lookupOrdersByPhone_withIssuedInvoice_shouldReturnOrdersWithPrice() {
        Invoice invoice = new Invoice();
        invoice.setId(UUID.randomUUID());
        invoice.setSubtotal(1000000.0);
        invoice.setTaxRate(10.0);
        invoice.setDiscount(5.0);
        invoice.setTotal(1045000.0);
        invoice.setIssuedAt(Instant.parse("2026-11-06T01:00:00Z"));

        when(orderRepository.findByCustomerPhoneOrderByCreatedAtDesc(eq(testPhone), any(Pageable.class)))
                .thenReturn(List.of(order));
        invoice.setOrder(order);
        when(invoiceRepository.findByOrderIdIn(List.of(orderId))).thenReturn(List.of(invoice));

        ApiResponse<List<CustomerOrderResponse>> response =
                customerPortalService.lookupOrdersByPhone(testPhone, 0, 20);

        assertThat(response).isNotNull();
        assertThat(response.getMessage()).isEqualTo("Orders retrieved successfully");
        assertThat(response.getData()).hasSize(1);

        CustomerOrderResponse item = response.getData().get(0);
        assertThat(item.id()).isEqualTo(orderId);
        assertThat(item.status()).isEqualTo(OrderStatus.ORDERED);
        assertThat(item.createdAt()).isEqualTo(Instant.parse("2026-11-06T00:00:00Z"));
        assertThat(item.curtains()).hasSize(1);
        assertThat(item.curtains().get(0).width()).isEqualTo(2.5);
        assertThat(item.curtains().get(0).height()).isEqualTo(3.0);
        assertThat(item.priceStatus()).isEqualTo(PriceStatus.ISSUED);
        assertThat(item.priceStatusLabel()).isEqualTo("Đã tính");
        assertThat(item.price()).isNotNull();
        assertThat(item.price().id()).isEqualTo(invoice.getId());
        assertThat(item.price().subtotal()).isEqualTo(1000000.0);
        assertThat(item.price().taxRate()).isEqualTo(10.0);
        assertThat(item.price().discount()).isEqualTo(5.0);
        assertThat(item.price().total()).isEqualTo(1045000.0);
        assertThat(item.price().issuedAt()).isEqualTo(Instant.parse("2026-11-06T01:00:00Z"));
    }

    @Test
    @DisplayName("lookupOrdersByPhone should return UNAVAILABLE price and null price object when invoice does not exist")
    void lookupOrdersByPhone_withoutInvoice_shouldReturnUnavailablePrice() {
        when(orderRepository.findByCustomerPhoneOrderByCreatedAtDesc(eq(testPhone), any(Pageable.class)))
                .thenReturn(List.of(order));
        when(invoiceRepository.findByOrderIdIn(List.of(orderId))).thenReturn(List.of());

        ApiResponse<List<CustomerOrderResponse>> response =
                customerPortalService.lookupOrdersByPhone(testPhone, 0, 20);

        assertThat(response.getData()).hasSize(1);
        CustomerOrderResponse item = response.getData().get(0);
        assertThat(item.priceStatus()).isEqualTo(PriceStatus.UNAVAILABLE);
        assertThat(item.priceStatusLabel()).isEqualTo("Chưa được tính");
        assertThat(item.price()).isNull();
    }

    @Test
    @DisplayName("lookupOrdersByPhone should return empty list when no orders match phone")
    void lookupOrdersByPhone_noOrdersFound_shouldReturnEmptyList() {
        when(orderRepository.findByCustomerPhoneOrderByCreatedAtDesc(eq(testPhone), any(Pageable.class)))
                .thenReturn(List.of());

        ApiResponse<List<CustomerOrderResponse>> response =
                customerPortalService.lookupOrdersByPhone(testPhone, 0, 20);

        assertThat(response.getData()).isNotNull().isEmpty();
        verifyNoInteractions(invoiceRepository);
    }

    @Test
    @DisplayName("lookupOrdersByPhone should throw IllegalArgumentException when page < 0")
    void lookupOrdersByPhone_negativePage_shouldThrow() {
        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> customerPortalService.lookupOrdersByPhone(testPhone, -1, 20));
        assertThat(ex.getMessage()).contains("Page index");
    }

    @Test
    @DisplayName("lookupOrdersByPhone should throw IllegalArgumentException when size < 1 or > 100")
    void lookupOrdersByPhone_invalidSize_shouldThrow() {
        assertThrows(IllegalArgumentException.class,
                () -> customerPortalService.lookupOrdersByPhone(testPhone, 0, 0));
        assertThrows(IllegalArgumentException.class,
                () -> customerPortalService.lookupOrdersByPhone(testPhone, 0, 101));
    }

    @Test
    @DisplayName("lookupOrdersByPhone should pass correct Pageable to repository")
    void lookupOrdersByPhone_pagination_passesPageable() {
        ArgumentCaptor<Pageable> captor = ArgumentCaptor.forClass(Pageable.class);
        when(orderRepository.findByCustomerPhoneOrderByCreatedAtDesc(eq(testPhone), captor.capture()))
                .thenReturn(List.of());

        customerPortalService.lookupOrdersByPhone(testPhone, 2, 15);

        Pageable captured = captor.getValue();
        assertThat(captured.getPageNumber()).isEqualTo(2);
        assertThat(captured.getPageSize()).isEqualTo(15);
    }

    @Test
    @DisplayName("lookupOrderByIdAndPhone should return order when order ID and phone match")
    void lookupOrderByIdAndPhone_matching_shouldReturnOrder() {
        when(orderRepository.findByIdAndCustomerPhone(orderId, testPhone)).thenReturn(Optional.of(order));
        when(invoiceRepository.findByOrderId(orderId)).thenReturn(Optional.empty());

        ApiResponse<CustomerOrderResponse> response =
                customerPortalService.lookupOrderByIdAndPhone(orderId, testPhone);

        assertThat(response.getData()).isNotNull();
        assertThat(response.getData().id()).isEqualTo(orderId);
        assertThat(response.getData().priceStatus()).isEqualTo(PriceStatus.UNAVAILABLE);
    }

    @Test
    @DisplayName("lookupOrderByIdAndPhone should throw OrderNotExistsException when order does not exist")
    void lookupOrderByIdAndPhone_nonexistentOrder_shouldThrow() {
        when(orderRepository.findByIdAndCustomerPhone(orderId, testPhone)).thenReturn(Optional.empty());

        assertThrows(OrderNotExistsException.class,
                () -> customerPortalService.lookupOrderByIdAndPhone(orderId, testPhone));
    }

    @Test
    @DisplayName("lookupOrderByIdAndPhone should throw OrderNotExistsException for cross-customer lookup (wrong phone)")
    void lookupOrderByIdAndPhone_crossCustomer_shouldThrowOrderNotExistsException() {
        String wrongPhone = "0911111111";
        // Query combines UUID + phone, so if phone doesn't match the customer of this order, repository returns empty
        when(orderRepository.findByIdAndCustomerPhone(orderId, wrongPhone)).thenReturn(Optional.empty());

        OrderNotExistsException ex = assertThrows(OrderNotExistsException.class,
                () -> customerPortalService.lookupOrderByIdAndPhone(orderId, wrongPhone));
        assertThat(ex.getMessage()).isEqualTo("Order does not exist");
    }
}
