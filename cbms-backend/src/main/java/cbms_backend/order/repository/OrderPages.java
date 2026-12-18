package cbms_backend.order.repository;

import cbms_backend.auth.service.StaffAccess;
import cbms_backend.core.paging.PageQuery;
import cbms_backend.core.paging.PageReader;
import cbms_backend.core.paging.PageResult;
import cbms_backend.order.entity.AssignmentRole;
import cbms_backend.order.entity.OrderStatus;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

@Repository
@RequiredArgsConstructor
public class OrderPages {
    private final PageReader reader;

    public record Assignment(UUID id, UUID orderId, String customerName, UUID userId, String userName,
                             AssignmentRole role) {}
    public record Job(UUID id, String customerName, OrderStatus status, Instant createdAt,
                      Integer curtainCount, String address) {}
    public record Option(UUID id, String customerName, OrderStatus status) {}
    public record Employee(UUID id, String name) {}

    public PageResult<Assignment> assignments(PageQuery page, UUID userId, UUID orderId) {
        var params = new java.util.HashMap<String, UUID>();
        params.put("userId", userId);
        params.put("orderId", orderId);
        return reader.read(page, Assignment.class, "a.id, o.id, c.name, u.id, u.name, a.role",
                "from OrderAssignment a join a.order o join o.customer c join a.user u"
                        + " where (:userId is null or u.id = :userId) and (:orderId is null or o.id = :orderId)",
                "o.createdAt desc, o.id desc, a.id", params);
    }

    public PageResult<Employee> employees(PageQuery page) {
        return reader.read(page, Employee.class, "u.id, u.name", """
                from User u where exists (select 1 from OrderAssignment a where a.user = u)
                and locate(lower(:q), lower(u.name)) > 0
                """, "u.name, u.id", Map.of("q", page.query()));
    }

    public PageResult<Job> jobs(PageQuery page, StaffAccess staff) {
        var roles = staff.workRoles();
        return reader.read(page, Job.class, """
                o.id, c.name, o.status, o.createdAt, size(o.curtains),
                case when :installer = true and exists (select 1 from OrderAssignment i
                    where i.order = o and i.user.id = :id and i.role = INSTALLER)
                    then address.address else null end
                """, """
                from Order o join o.customer c left join o.customerAddress address
                where exists (select 1 from OrderAssignment a
                    where a.order = o and a.user.id = :id and a.role in :roles)
                """, "o.createdAt desc, o.id desc", Map.of("id", staff.id(), "roles", roles,
                        "installer", roles.contains(AssignmentRole.INSTALLER)));
    }

    private static final String SEARCH = """
            and (locate(lower(:q), lower(c.name)) > 0 or locate(lower(:q), lower(cast(o.id as String))) > 0)
            """;

    public PageResult<Option> stockOrders(PageQuery page, StaffAccess staff) {
        return reader.read(page, Option.class, "o.id, c.name, o.status", """
                from Order o join o.customer c where o.status not in (COMPLETED, CANCELED)
                and (:manager = true or (:sewer = true and exists (select 1 from OrderAssignment a
                    where a.order = o and a.user.id = :id and a.role = SEWER)))
                """ + SEARCH, "o.createdAt desc, o.id desc", Map.of("q", page.query(),
                "manager", staff.managesOrders(), "sewer", staff.isSewer(), "id", staff.id()));
    }

    public PageResult<Option> billable(PageQuery page) {
        return reader.read(page, Option.class, "o.id, c.name, o.status", """
                from Order o join o.customer c where o.status = COMPLETED
                and not exists (select 1 from Invoice i where i.order = o)
                """ + SEARCH, "o.createdAt desc, o.id desc", Map.of("q", page.query()));
    }
}
