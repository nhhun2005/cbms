package cbms_backend;

import cbms_backend.core.exception.CannotDeleteLastCurtainException;
import cbms_backend.material.dto.create_stock_in.CreateStockInRequest;
import cbms_backend.material.dto.create_stock_out.CreateStockOutRequest;
import cbms_backend.material.dto.update_material.CorrectStockRequest;
import cbms_backend.material.service.MaterialService;
import cbms_backend.material.service.StockMovementService;
import cbms_backend.order.dto.update_order.UpdateOrderStatusRequest;
import cbms_backend.order.entity.OrderStatus;
import cbms_backend.order.service.CurtainService;
import cbms_backend.order.service.OrderService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class StockAndCurtainConcurrencyTest {
    @Autowired JdbcClient jdbc;
    @Autowired StockMovementService stock;
    @Autowired MaterialService materials;
    @Autowired OrderService orders;
    @Autowired CurtainService curtains;

    private UUID customerId;
    private UUID orderId;
    private UUID materialId;
    private UUID supplierId;

    @BeforeEach
    void prepare() {
        String phone = "09" + String.format("%08d", java.util.concurrent.ThreadLocalRandom.current().nextInt(100_000_000));
        customerId = jdbc.sql("insert into customer_information(name, phone) values ('Khách thử', :phone) returning id")
                .param("phone", phone).query(UUID.class).single();
        orderId = jdbc.sql("insert into orders(customer_id) values (:customer) returning id")
                .param("customer", customerId).query(UUID.class).single();
        materialId = jdbc.sql("insert into materials(name, unit, quantity) values (:name, 'm', 10) returning id")
                .param("name", "Vải thử " + UUID.randomUUID()).query(UUID.class).single();
        supplierId = jdbc.sql("insert into suppliers(name) values (:name) returning id")
                .param("name", "Nhà cung cấp thử " + UUID.randomUUID()).query(UUID.class).single();
    }

    @AfterEach
    void removeFixtures() {
        deleteFixture("delete from stock_movements where material_id = :id", materialId);
        deleteFixture("delete from orders where id = :id", orderId);
        deleteFixture("delete from customer_information where id = :id", customerId);
        deleteFixture("delete from materials where id = :id", materialId);
        deleteFixture("delete from suppliers where id = :id", supplierId);
    }

    @Test
    void cancellationAndConcurrentIssueLeaveStockAndHistoryConsistent() throws Exception {
        var staff = SrsTestStaff.owner();
        var outcome = runTogether(() -> {
            try {
                stock.recordStockOut(new CreateStockOutRequest(materialId, orderId, 3.0), staff);
                return true;
            } catch (IllegalArgumentException canceled) {
                assertTrue(canceled.getMessage().contains("canceled"));
                return false;
            }
        }, () -> orders.updateOrderStatus(orderId, new UpdateOrderStatusRequest(OrderStatus.CANCELED), staff).getData().status());
        assertEquals(OrderStatus.CANCELED, outcome.second());
        assertEquals(10.0, quantity());
        assertEquals(outcome.first() ? 1 : 0, movementCount("OUT"));
        assertEquals(outcome.first() ? 1 : 0, movementCount("IN"));

        orders.updateOrderStatus(orderId, new UpdateOrderStatusRequest(OrderStatus.CANCELED), staff);
        assertEquals(10.0, quantity());
        assertEquals(outcome.first() ? 1 : 0, movementCount("IN"));
    }

    @Test
    void stockCorrectionAndConcurrentReceiptReconcileWithTheAuditHistory() throws Exception {
        var staff = SrsTestStaff.owner();
        runTogether(() -> materials.correctStock(materialId, new CorrectStockRequest(7.0, "Đếm lại tồn"), staff.id()),
                () -> stock.recordStockIn(new CreateStockInRequest(materialId, supplierId, 3.0)));
        assertEquals(1, movementCount("IN"));
        assertEquals(1, movementCount("ADJUSTMENT"));
        assertEquals(quantity(), 10.0 + jdbc.sql("select sum(quantity) from stock_movements where material_id = :id")
                .param("id", materialId).query(Double.class).single());
        assertEquals("Đếm lại tồn", jdbc.sql("select reason from stock_movements where material_id = :id and type = 'ADJUSTMENT'")
                .param("id", materialId).query(String.class).single());
    }

    @Test
    void twoConcurrentDeletionsKeepTheLastCurtainInTheOrder() throws Exception {
        UUID first = curtain();
        UUID second = curtain();
        var removed = runTogether(() -> deleteCurtain(first), () -> deleteCurtain(second));
        assertNotEquals(removed.first(), removed.second());
        assertEquals(1, jdbc.sql("select count(*) from curtains where order_id = :id")
                .param("id", orderId).query(Integer.class).single());
    }

    private void deleteFixture(String sql, UUID id) {
        if (id != null) jdbc.sql(sql).param("id", id).update();
    }

    private double quantity() {
        return jdbc.sql("select quantity from materials where id = :id").param("id", materialId).query(Double.class).single();
    }

    private int movementCount(String type) {
        return jdbc.sql("select count(*) from stock_movements where material_id = :id and type = :type")
                .param("id", materialId).param("type", type).query(Integer.class).single();
    }

    private UUID curtain() {
        return jdbc.sql("insert into curtains(order_id, width, height) values (:order, 2, 3) returning id")
                .param("order", orderId).query(UUID.class).single();
    }

    private boolean deleteCurtain(UUID id) {
        try {
            curtains.deleteCurtain(id);
            return true;
        } catch (CannotDeleteLastCurtainException expected) {
            return false;
        }
    }

    private <A, B> Outcomes<A, B> runTogether(Callable<A> first, Callable<B> second) throws Exception {
        var gate = new CountDownLatch(2);
        try (var executor = Executors.newFixedThreadPool(2)) {
            var one = executor.submit(() -> {
                gate.countDown();
                assertTrue(gate.await(5, TimeUnit.SECONDS));
                return first.call();
            });
            var two = executor.submit(() -> {
                gate.countDown();
                assertTrue(gate.await(5, TimeUnit.SECONDS));
                return second.call();
            });
            return new Outcomes<>(one.get(10, TimeUnit.SECONDS), two.get(10, TimeUnit.SECONDS));
        }
    }

    private record Outcomes<A, B>(A first, B second) {}
}
