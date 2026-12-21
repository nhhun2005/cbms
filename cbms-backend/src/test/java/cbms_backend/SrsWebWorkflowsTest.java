package cbms_backend;

import cbms_backend.core.exception.InvalidInvitationTokenException;
import cbms_backend.user.dto.invitation.AcceptInvitationRequest;
import cbms_backend.user.dto.invitation.CreateInvitationRequest;
import cbms_backend.user.service.InvitationService;
import com.jayway.jsonpath.JsonPath;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

import java.time.YearMonth;
import java.time.ZoneId;
import java.util.Set;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@Transactional
class SrsWebWorkflowsTest {
    private static final String BASE = "/api/v1";
    private static final String PASSWORD = "valid-test-password";

    @Autowired WebApplicationContext context;
    @Autowired JdbcClient jdbc;
    @Autowired PasswordEncoder passwords;
    @Autowired InvitationService invitations;
    @Autowired EntityManager entityManager;

    private MockMvc mvc;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
    }

    @Test
    void theFourStaffRolesHaveTheirExpectedScopesAndLivePermissions() throws Exception {
        var owner = staff("Chủ tiệm");
        var receptionist = staff("Lễ tân");
        var sewer = staff("Thợ may");
        var installer = staff("Thợ lắp đặt");
        var customer = customer();
        var owned = order(customer, "ORDERED", "2096-02-04 09:30:00+07");
        var other = order(customer, "ORDERED", "2096-02-04 09:35:00+07");
        assign(owned, sewer.id(), "SEWER");
        assign(owned, installer.id(), "INSTALLER");
        UUID material = jdbc.sql("insert into materials(name, unit, quantity) values ('Vải thử nghiệm', 'm', 10) returning id")
                .query(UUID.class).single();
        String issue = "{\"materialId\":\"" + material + "\",\"orderId\":\"" + owned + "\",\"quantity\":2}";
        mvc.perform(post(BASE + "/stock-movements/out").session(sewer.session()).with(csrf())
                        .contentType("application/json").content(issue))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.data.currentMaterialQuantity").value(8));
        mvc.perform(post(BASE + "/stock-movements/in").session(sewer.session()).with(csrf())
                        .contentType("application/json").content("{}"))
                .andExpect(status().isForbidden());

        mvc.perform(get(BASE + "/orders")).andExpect(status().isUnauthorized());
        mvc.perform(get(BASE + "/users/assignable").session(receptionist.session())).andExpect(status().isOk());
        mvc.perform(get(BASE + "/users").session(receptionist.session())).andExpect(status().isForbidden());
        mvc.perform(get(BASE + "/statistics?year=2096&month=2&group=CUSTOMER").session(receptionist.session()))
                .andExpect(status().isForbidden());
        mvc.perform(get(BASE + "/statistics?year=2096&month=2&group=CUSTOMER").session(owner.session()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.months[1].orderCount").value(2));
        mvc.perform(get(BASE + "/materials").session(sewer.session())).andExpect(status().isOk());
        mvc.perform(get(BASE + "/materials").session(installer.session())).andExpect(status().isForbidden());
        mvc.perform(get(BASE + "/orders").session(sewer.session()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].id").value(owned.toString()))
                .andExpect(jsonPath("$.data[0].customer.phone").isEmpty());
        mvc.perform(get(BASE + "/orders/{id}", other).session(sewer.session())).andExpect(status().isForbidden());
        mvc.perform(get(BASE + "/orders/{id}", owned).session(installer.session()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.customer.phone").value(customer.phone()));
        mvc.perform(patch(BASE + "/orders/{id}/status", owned).session(sewer.session())
                        .contentType("application/json").content("{\"status\":\"SEWING\"}"))
                .andExpect(status().isForbidden());
        changeStatus(sewer.session(), owned, "SEWING", 200);
        changeStatus(sewer.session(), owned, "SEWN", 200);
        changeStatus(sewer.session(), owned, "INSTALLING", 403);
        changeStatus(installer.session(), owned, "INSTALLING", 200);
        changeStatus(installer.session(), owned, "COMPLETED", 200);

        UUID inventoryRead = jdbc.sql("select id from permissions where name = 'READ_INVENTORY'").query(UUID.class).single();
        UUID customRole = jdbc.sql("insert into roles(name) values (:name) returning id")
                .param("name", "Kiểm thử " + UUID.randomUUID().toString().substring(0, 8)).query(UUID.class).single();
        jdbc.sql("insert into role_permissions(role_id, permission_id) values (:role, :permission)")
                .param("role", customRole).param("permission", inventoryRead).update();
        jdbc.sql("insert into user_roles(user_id, role_id) values (:user, :role)")
                .param("user", sewer.id()).param("role", customRole).update();
        jdbc.sql("delete from role_permissions where role_id = :role and permission_id = :permission")
                .param("role", role("Thợ may")).param("permission", inventoryRead).update();
        entityManager.clear();
        mvc.perform(get(BASE + "/materials").session(sewer.session())).andExpect(status().isOk());
        jdbc.sql("delete from user_roles where user_id = :user and role_id = :role")
                .param("user", sewer.id()).param("role", customRole).update();
        entityManager.clear();
        mvc.perform(get(BASE + "/materials").session(sewer.session())).andExpect(status().isForbidden());
        mvc.perform(head(BASE + "/materials").session(sewer.session())).andExpect(status().isForbidden());
    }

    @Test
    void pagesBoundQueriesAndKeepAssignmentsAndWorkScoped() throws Exception {
        var owner = staff("Chủ tiệm");
        var sewer = staff("Thợ may");
        var installer = staff("Thợ lắp đặt");
        var stats = entityManager.getEntityManagerFactory()
                .unwrap(org.hibernate.SessionFactory.class).getStatistics();
        boolean enabled = stats.isStatisticsEnabled();
        try {
            stats.setStatisticsEnabled(true);
            for (int n = 0; n < 21; n++) {
                var customer = customer();
                var id = order(customer, "COMPLETED", "2096-01-01 00:00:00+07");
                assign(id, sewer.id(), "SEWER");
                assign(id, installer.id(), "INSTALLER");
                jdbc.sql("insert into invoice_requests(order_id) values (:id)").param("id", id).update();
                if (n != 0) {
                    jdbc.sql("insert into invoices(order_id, customer_id, subtotal, tax_rate, total) values (:id,:c,1,0,1)")
                            .param("id", id).param("c", customer.id()).update();
                }
            }
            entityManager.clear();
            for (String path : List.of("/orders/assignments/page", "/invoices/page", "/invoice-requests",
                    "/customers/page", "/orders/work")) {
                long before = stats.getPrepareStatementCount();
                mvc.perform(get(BASE + path).session(path.equals("/orders/work") ? sewer.session() : owner.session())
                                .param("size", "15"))
                        .andExpect(status().isOk()).andExpect(jsonPath("$.data.content.length()").value(15))
                        .andExpect(jsonPath("$.data.content[0].curtains").doesNotExist());
                long statements = stats.getPrepareStatementCount() - before;
                org.junit.jupiter.api.Assertions.assertTrue(statements > 0 && statements <= 6,
                        path + " executed " + statements + " statements");
            }
            mvc.perform(get(BASE + "/orders/assignments/page").session(owner.session())
                            .param("userId", sewer.id().toString()).param("page", "1"))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.data.totalElements").value(21))
                    .andExpect(jsonPath("$.data.content.length()").value(6))
                    .andExpect(jsonPath("$.data.content[0].role").value("SEWER"));
            mvc.perform(get(BASE + "/orders/work").session(sewer.session()).param("userId", installer.id().toString()))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.data.totalElements").value(21))
                    .andExpect(jsonPath("$.data.content[0].address").isEmpty());
            mvc.perform(get(BASE + "/orders/stock-options").session(sewer.session()))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.data.totalElements").value(0));
            for (String path : List.of("/orders/assignments/page", "/orders/assignments/employees",
                    "/orders/billable", "/users/assignable/page", "/invoices/page", "/suppliers/page")) {
                mvc.perform(get(BASE + path).session(sewer.session())).andExpect(status().isForbidden());
            }
            mvc.perform(get(BASE + "/orders/assignments/page").session(owner.session()).param("size", "101"))
                    .andExpect(status().isBadRequest());
            mvc.perform(get(BASE + "/customers/page").session(owner.session()).param("page", "-1"))
                    .andExpect(status().isBadRequest());
        } finally {
            stats.setStatisticsEnabled(enabled);
        }
    }

    @Test
    void orderPageAndDashboardRespectStaffScopeAndReturnSummaries() throws Exception {
        var owner = staff("Chủ tiệm");
        var sewer = staff("Thợ may");
        var installer = staff("Thợ lắp đặt");
        var customer = customer();
        var month = YearMonth.now(ZoneId.of("Asia/Ho_Chi_Minh"));
        String monthStart = month + "-01 00:00:00+07";
        var oldest = order(customer, "ORDERED", "2000-01-01 00:00:00+07");
        var completed = order(customer, "COMPLETED", monthStart);
        var canceled = order(customer, "CANCELED", monthStart);
        assign(oldest, sewer.id(), "SEWER");
        assign(oldest, installer.id(), "INSTALLER");
        assign(completed, installer.id(), "INSTALLER");
        jdbc.sql("insert into invoice_requests(order_id) values (:first), (:second)")
                .param("first", completed).param("second", canceled).update();
        jdbc.sql("""
                insert into invoices(order_id, customer_id, subtotal, tax_rate, total)
                values (:order, :customer, 1, 0, 1)
                """).param("order", completed).param("customer", customer.id()).update();

        mvc.perform(get(BASE + "/customers/options").session(owner.session()).param("query", customer.phone()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.content[0].id").value(customer.id().toString()))
                .andExpect(jsonPath("$.data.content[0].addresses").doesNotExist());
        mvc.perform(get(BASE + "/orders/billable").session(owner.session()).param("query", completed.toString()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.totalElements").value(0));
        mvc.perform(get(BASE + "/orders/stock-options").session(sewer.session()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.content[0].id").value(oldest.toString()));
        mvc.perform(get(BASE + "/orders/page").session(owner.session())
                        .param("customerId", customer.id().toString()).param("size", "1").param("page", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(3))
                .andExpect(jsonPath("$.data.content[0].id").value(oldest.toString()))
                .andExpect(jsonPath("$.data.content[0].customerPhone").value(customer.phone()))
                .andExpect(jsonPath("$.data.content[0].assignments").doesNotExist());
        mvc.perform(get(BASE + "/orders/page").session(sewer.session()).param("size", "1"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.content[0].id").value(oldest.toString()))
                .andExpect(jsonPath("$.data.content[0].customerPhone").isEmpty());
        mvc.perform(get(BASE + "/orders/page").session(sewer.session()).param("query", customer.phone()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.totalElements").value(0));
        mvc.perform(get(BASE + "/orders/page").session(installer.session())
                        .param("query", customer.phone()).param("status", "COMPLETED"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.content[0].id").value(completed.toString()));
        mvc.perform(get(BASE + "/orders/page").session(owner.session()).param("size", "101"))
                .andExpect(status().isBadRequest());
        mvc.perform(get(BASE + "/orders/dashboard").session(installer.session()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.stages.length()").value(2))
                .andExpect(jsonPath("$.data.ongoing.length()").value(1))
                .andExpect(jsonPath("$.data.ongoing[0].id").value(oldest.toString()))
                .andExpect(jsonPath("$.data.monthly").value(1))
                .andExpect(jsonPath("$.data.completed").value(1));
        mvc.perform(get(BASE + "/invoice-requests/pending-count").session(owner.session()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data").value(1));
        mvc.perform(get(BASE + "/invoice-requests/pending-count").session(sewer.session()))
                .andExpect(status().isForbidden());
    }

    @Test
    void disabledAndReenabledAccountMustSignInAgain() throws Exception {
        var owner = staff("Chủ tiệm");
        var worker = staff("Thợ may");
        org.junit.jupiter.api.Assertions.assertEquals(1800, worker.session().getMaxInactiveInterval());
        for (String action : new String[]{"disable", "enable"}) {
            mvc.perform(patch(BASE + "/users/{id}/{action}", worker.id(), action).session(owner.session()).with(csrf()))
                    .andExpect(status().isOk());
        }
        mvc.perform(get(BASE + "/auth/me").session(worker.session())).andExpect(status().isUnauthorized());
        mvc.perform(get(BASE + "/auth/me").session(login(worker.phone()))).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.sessionVersion").doesNotExist());
    }

    @Test
    void excessiveOffsetsAreRejectedBeforeCallingJpa() throws Exception {
        var owner = staff("Chủ tiệm");
        var customer = customer();
        String query = "?page=2147483647&size=100";
        for (String path : List.of("/public/orders/lookup", "/public/orders/lookup/page")) {
            mvc.perform(post(BASE + path + query).contentType("application/json").content(phoneBody(customer)))
                    .andExpect(status().isBadRequest());
        }
        for (String path : List.of("/orders/page", "/invoice-requests", "/roles/page")) {
            mvc.perform(get(BASE + path + query).session(owner.session())).andExpect(status().isBadRequest());
        }
    }

    @Test
    void legacyLookupBatchesInvoicesAndCurtains() throws Exception {
        var customer = customer();
        for (int i = 0; i < 8; i++) {
            var id = order(customer, "COMPLETED", "2096-01-15 10:00:00+07");
            jdbc.sql("insert into curtains(order_id, width, height) values (:id, 1, 2)").param("id", id).update();
            if (i % 2 == 0) {
                jdbc.sql("insert into invoices(order_id, customer_id, subtotal, tax_rate, total) values (:id,:c,1,0,1)")
                        .param("id", id).param("c", customer.id()).update();
            }
        }
        entityManager.clear();
        var stats = entityManager.getEntityManagerFactory()
                .unwrap(org.hibernate.SessionFactory.class).getStatistics();
        boolean enabled = stats.isStatisticsEnabled();
        try {
            stats.setStatisticsEnabled(true);
            long before = stats.getPrepareStatementCount();
            mvc.perform(post(BASE + "/public/orders/lookup").contentType("application/json").content(phoneBody(customer)))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.data.length()").value(8));
            org.junit.jupiter.api.Assertions.assertEquals(3, stats.getPrepareStatementCount() - before);
        } finally {
            stats.setStatisticsEnabled(enabled);
        }
    }

    @Test
    void publicPaginationAndInvoiceStatusRemainConsistent() throws Exception {
        var owner = staff("Chủ tiệm");
        var customer = customer();
        var order = order(customer, "COMPLETED", "2096-01-15 10:00:00+07");
        var directOrder = order(customer, "COMPLETED", "2096-01-16 10:00:00+07");
        jdbc.sql("insert into curtains(order_id, width, height) values (:id, 1.25, 2.1)").param("id", order).update();

        mvc.perform(post(BASE + "/public/orders/lookup/page?page=0&size=1")
                        .contentType("application/json").content(phoneBody(customer)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.hasNext").value(true))
                .andExpect(jsonPath("$.data.content[0].id").value(directOrder.toString()));
        mvc.perform(post(BASE + "/public/orders/lookup/page?page=1&size=1")
                        .contentType("application/json").content(phoneBody(customer)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.hasNext").value(false))
                .andExpect(jsonPath("$.data.content[0].id").value(order.toString()));

        String path = BASE + "/public/orders/" + order + "/invoice-request";
        var first = mvc.perform(post(path).contentType("application/json").content(phoneBody(customer)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value("PENDING")).andReturn();
        var repeated = mvc.perform(post(path).contentType("application/json").content(phoneBody(customer)))
                .andExpect(status().isOk()).andReturn();
        assertEquals(JsonPath.parse(first.getResponse().getContentAsString()).read("$.data", Map.class),
                JsonPath.parse(repeated.getResponse().getContentAsString()).read("$.data", Map.class));
        for (UUID id : Set.of(order, directOrder)) {
            mvc.perform(post(BASE + "/invoices").session(owner.session()).with(csrf())
                            .contentType("application/json").content("{\"orderId\":\"" + id + "\",\"discount\":5}"))
                    .andExpect(status().isCreated());
        }
        mvc.perform(post(path + "/lookup").contentType("application/json").content(phoneBody(customer)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value("ISSUED"));
    }

    @Test
    void persistentInvitationReplacementAndConsumptionAreAtomicForOnePhone() {
        UUID role = role("Thợ lắp đặt");
        String phone = phone();
        var original = invitations.createInvitation(new CreateInvitationRequest("Người đầu", phone, Set.of(role))).getData();
        var replacement = invitations.createInvitation(new CreateInvitationRequest("Người sau", phone, Set.of(role))).getData();
        assertEquals("Người sau", invitations.verifyInvitation(replacement.token()).getData().name());
        var created = invitations.acceptInvitation(new AcceptInvitationRequest(replacement.token(), PASSWORD)).getData();
        assertEquals(Set.of("Thợ lắp đặt"), created.roles());
        entityManager.flush();
        assertEquals(0, jdbc.sql("select count(*) from staff_invitations where phone = :phone")
                .param("phone", phone).query(Integer.class).single());
        assertThrows(InvalidInvitationTokenException.class, () -> invitations.verifyInvitation(original.token()));
        assertThrows(InvalidInvitationTokenException.class,
                () -> invitations.acceptInvitation(new AcceptInvitationRequest(replacement.token(), PASSWORD)));
    }

    @Test
    void statisticsUseVietnameseMonthBoundariesAndCountEachEmployeeOncePerOrder() throws Exception {
        var owner = staff("Chủ tiệm");
        var customer = customer();
        UUID order = order(customer, "COMPLETED", "2094-02-28 17:30:00+00");
        UUID canceled = order(customer, "CANCELED", "2094-02-28 17:35:00+00");
        assign(order, owner.id(), "CREATOR");
        assign(order, owner.id(), "SEWER");
        assign(canceled, owner.id(), "CREATOR");
        for (UUID id : Set.of(order, canceled)) {
            jdbc.sql("""
                    insert into invoices(order_id, customer_id, subtotal, tax_rate, total, issued_at)
                    values (:order, :customer, 100000, 0.1, 110000, timestamptz '2094-02-28 17:40:00+00')
                    """).param("order", id).param("customer", customer.id()).update();
        }
        mvc.perform(get(BASE + "/statistics/months?year=2094").session(owner.session()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.length()").value(12))
                .andExpect(jsonPath("$.data[2].revenue").value(110000));
        mvc.perform(get(BASE + "/statistics/groups/page?year=2094&month=3&group=EMPLOYEE&size=1").session(owner.session()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.content[0].count").value(2));
        mvc.perform(get(BASE + "/statistics?year=2094&month=3&group=EMPLOYEE").session(owner.session()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.months[1].orderCount").value(0))
                .andExpect(jsonPath("$.data.months[2].orderCount").value(2))
                .andExpect(jsonPath("$.data.months[2].revenue").value(110000))
                .andExpect(jsonPath("$.data.groups[0].count").value(2));
    }

    @Test
    void issuedMaterialsCountOnlyActiveIssuesForTheRequestedOrder() throws Exception {
        var owner = staff("Chủ tiệm");
        var sewer = staff("Thợ may");
        var customer = customer();
        var active = order(customer, "ORDERED", "2096-02-04 09:30:00+07");
        var canceled = order(customer, "CANCELED", "2096-02-04 09:35:00+07");
        var material = jdbc.sql("insert into materials(name, unit, quantity) values ('Vải mẫu', 'm', 10) returning id")
                .query(UUID.class).single();
        jdbc.sql("""
                insert into stock_movements(material_id, order_id, type, quantity, voided_at) values
                (:m, :a, 'OUT', 2, null), (:m, :a, 'OUT', 1.5, null), (:m, :a, 'OUT', 4, now()),
                (:m, :a, 'IN', 6, null), (:m, :c, 'OUT', 3, null)
                """).param("m", material).param("a", active).param("c", canceled).update();
        String path = BASE + "/stock-movements/orders/{id}/materials";
        mvc.perform(get(path, active).session(owner.session()).param("size", "1"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.content[0].id").value(material.toString()))
                .andExpect(jsonPath("$.data.content[0].unit").value("m"))
                .andExpect(jsonPath("$.data.content[0].quantity").value(3.5));
        mvc.perform(get(path, canceled).session(owner.session()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.content").isEmpty());
        mvc.perform(get(path, active).session(sewer.session())).andExpect(status().isForbidden());
    }

    @Test
    void reversingAReceiptKeepsHistoryAndDoesNotUnlinkItsSupplier() throws Exception {
        var owner = staff("Chủ tiệm");
        UUID supplier = jdbc.sql("insert into suppliers(name) values (:name) returning id")
                .param("name", "Nhà cung cấp " + UUID.randomUUID()).query(UUID.class).single();
        UUID material = jdbc.sql("insert into materials(name, unit, quantity) values (:name, 'm', 10) returning id")
                .param("name", "Vải " + UUID.randomUUID()).query(UUID.class).single();
        String intake = "{\"materialId\":\"" + material + "\",\"supplierId\":\"" + supplier + "\",\"quantity\":3}";
        var result = mvc.perform(post(BASE + "/stock-movements/in").session(owner.session()).with(csrf())
                        .contentType("application/json").content(intake))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.data.currentMaterialQuantity").value(13))
                .andReturn();
        String id = JsonPath.parse(result.getResponse().getContentAsString()).read("$.data.id");
        mvc.perform(delete(BASE + "/stock-movements/{id}", id).session(owner.session()).with(csrf()))
                .andExpect(status().isOk());
        mvc.perform(delete(BASE + "/stock-movements/{id}", id).session(owner.session()).with(csrf()))
                .andExpect(status().isOk());
        mvc.perform(get(BASE + "/materials/{material}", material).session(owner.session()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.quantity").value(10));
        mvc.perform(get(BASE + "/stock-movements/history").session(owner.session())
                        .param("supplierId", supplier.toString()).param("from", "2000-01-01T00:00:00Z"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data[0].id").value(id))
                .andExpect(jsonPath("$.data[0].voidedAt").isNotEmpty());
        mvc.perform(get(BASE + "/stock-movements/history/page").session(owner.session())
                        .param("supplierId", supplier.toString()).param("size", "1"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.content[0].voidedAt").isNotEmpty())
                .andExpect(jsonPath("$.data.content[0].currentMaterialQuantity").value(10));
        mvc.perform(get(BASE + "/materials/page").session(owner.session()).param("query", material.toString()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.content[0].used").value(true));
        mvc.perform(get(BASE + "/suppliers/page").session(owner.session())
                        .param("query", jdbc.sql("select name from suppliers where id=:id")
                                .param("id", supplier).query(String.class).single()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.content[0].used").value(true));
        mvc.perform(delete(BASE + "/suppliers/{id}", supplier).session(owner.session()).with(csrf()))
                .andExpect(status().isConflict());
    }

    private void changeStatus(MockHttpSession session, UUID orderId, String target, int expected) throws Exception {
        mvc.perform(patch(BASE + "/orders/{id}/status", orderId).with(csrf()).session(session)
                        .contentType("application/json").content("{\"status\":\"" + target + "\"}"))
                .andExpect(status().is(expected));
    }

    private MockHttpSession login(String phone) throws Exception {
        var result = mvc.perform(post(BASE + "/auth/login").with(csrf())
                        .contentType("application/json")
                        .content("{\"phone\":\"" + phone + "\",\"password\":\"" + PASSWORD + "\"}"))
                .andExpect(status().isOk()).andReturn();
        return (MockHttpSession) result.getRequest().getSession(false);
    }

    private Staff staff(String kind) throws Exception {
        String phone = phone();
        UUID id = UUID.randomUUID();
        jdbc.sql("insert into users(id, name, phone, password) values (:id, :name, :phone, :password)")
                .param("id", id).param("name", kind).param("phone", phone).param("password", passwords.encode(PASSWORD)).update();
        jdbc.sql("insert into user_roles(user_id, role_id) values (:user, :role)")
                .param("user", id).param("role", role(kind)).update();
        return new Staff(id, phone, login(phone));
    }

    private UUID role(String name) {
        return jdbc.sql("select id from roles where name = :name").param("name", name).query(UUID.class).single();
    }

    private Customer customer() {
        String phone = phone();
        UUID id = jdbc.sql("insert into customer_information(name, phone) values ('Khách thử nghiệm', :phone) returning id")
                .param("phone", phone).query(UUID.class).single();
        return new Customer(id, phone);
    }

    private UUID order(Customer customer, String status, String instant) {
        return jdbc.sql("""
                insert into orders(customer_id, status, created_at)
                values (:customer, :status, cast(:instant as timestamptz)) returning id
                """).param("customer", customer.id()).param("status", status).param("instant", instant).query(UUID.class).single();
    }

    private void assign(UUID order, UUID user, String role) {
        jdbc.sql("insert into order_assignments(order_id, user_id, role) values (:order, :user, :role)")
                .param("order", order).param("user", user).param("role", role).update();
    }

    private String phoneBody(Customer customer) {
        return "{\"phone\":\"" + customer.phone() + "\"}";
    }

    private String phone() {
        return "09" + String.format("%08d", ThreadLocalRandom.current().nextInt(100_000_000));
    }

    private record Customer(UUID id, String phone) {}
    private record Staff(UUID id, String phone, MockHttpSession session) {}
}
