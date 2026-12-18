package cbms_backend.order.service;

import static cbms_backend.SrsTestStaff.owner;

import cbms_backend.customer.repository.*;
import cbms_backend.invoice.repository.InvoiceRepository;
import cbms_backend.material.entity.*;
import cbms_backend.material.repository.*;
import cbms_backend.order.dto.update_order.UpdateOrderStatusRequest;
import cbms_backend.order.entity.*;
import cbms_backend.order.repository.OrderRepository;
import cbms_backend.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;
import java.util.*;
import java.util.stream.Stream;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OrderWorkflowTest {
    @Mock OrderRepository orders;
    @Mock CustomerInformationRepository customers;
    @Mock CustomerAddressRepository addresses;
    @Mock UserRepository users;
    @Mock StockMovementRepository movements;
    @Mock InvoiceRepository invoices;
    @Mock MaterialRepository materials;
    @InjectMocks OrderServiceImplement service;

    static Stream<org.junit.jupiter.params.provider.Arguments> transitions() {
        return Arrays.stream(OrderStatus.values()).flatMap(from -> Arrays.stream(OrderStatus.values())
                .map(to -> org.junit.jupiter.params.provider.Arguments.of(from, to)));
    }

    @ParameterizedTest
    @MethodSource("transitions")
    void enforceEveryTransition(OrderStatus from, OrderStatus to) {
        Order order = new Order();
        order.setId(UUID.randomUUID());
        order.setStatus(from);
        when(orders.findByIdForUpdate(order.getId())).thenReturn(Optional.of(order));
        boolean allowed = (from == OrderStatus.ORDERED && (to == OrderStatus.SEWING || to == OrderStatus.CANCELED))
                || (from == OrderStatus.SEWING && to == OrderStatus.SEWN)
                || (from == OrderStatus.SEWN && to == OrderStatus.INSTALLING)
                || (from == OrderStatus.INSTALLING && to == OrderStatus.COMPLETED);
        if (allowed) {
            when(orders.save(order)).thenReturn(order);
            assertEquals(to, service.updateOrderStatus(order.getId(), new UpdateOrderStatusRequest(to), owner()).getData().status());
        } else if (from == OrderStatus.CANCELED && to == OrderStatus.CANCELED) {
            service.updateOrderStatus(order.getId(), new UpdateOrderStatusRequest(to), owner());
            verifyNoInteractions(materials, movements);
            verify(orders, never()).save(any());
        } else {
            assertThrows(IllegalArgumentException.class,
                    () -> service.updateOrderStatus(order.getId(), new UpdateOrderStatusRequest(to), owner()));
            assertEquals(from, order.getStatus());
            verify(orders, never()).save(any());
            verifyNoInteractions(materials, movements);
        }
    }

    @Test
    void cancellationRestoresAggregatedStockOnceAndKeepsOutHistory() {
        Order order = new Order();
        order.setId(UUID.randomUUID());
        Material material = new Material();
        material.setId(UUID.randomUUID());
        material.setQuantity(10.0);
        StockMovement first = new StockMovement();
        first.setMaterial(material); first.setQuantity(3.0); first.setType(StockMovementType.OUT);
        StockMovement second = new StockMovement();
        second.setMaterial(material); second.setQuantity(2.0); second.setType(StockMovementType.OUT);
        when(orders.findByIdForUpdate(order.getId())).thenReturn(Optional.of(order));
        when(orders.save(order)).thenReturn(order);
        when(movements.findByOrderIdAndTypeAndVoidedAtIsNull(order.getId(), StockMovementType.OUT))
                .thenReturn(List.of(first, second));
        when(materials.lockForReturn(java.util.Set.of(material.getId()))).thenReturn(List.of(material));
        service.updateOrderStatus(order.getId(), new UpdateOrderStatusRequest(OrderStatus.CANCELED), owner());
        service.updateOrderStatus(order.getId(), new UpdateOrderStatusRequest(OrderStatus.CANCELED), owner());
        assertEquals(15.0, material.getQuantity());
        assertEquals(OrderStatus.CANCELED, order.getStatus());
        ArgumentCaptor<StockMovement> returned = ArgumentCaptor.forClass(StockMovement.class);
        verify(movements).save(returned.capture());
        assertEquals(StockMovementType.IN, returned.getValue().getType());
        assertEquals(5.0, returned.getValue().getQuantity());
        assertSame(order, returned.getValue().getOrder());
        verify(materials).save(material);
        verify(movements, never()).delete(any());
        assertEquals(StockMovementType.OUT, first.getType());
    }
}
