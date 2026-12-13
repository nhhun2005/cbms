package cbms_backend.statistics;

import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class StatisticsService {
    public enum Group { CUSTOMER, EMPLOYEE }

    public record Month(int month, long orderCount, BigDecimal revenue) {}
    public record OrderGroup(UUID id, String name, long count) {}
    public record Report(List<Month> months, List<OrderGroup> groups) {}

    private static final ZoneId SHOP_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final String MONTHLY = """
            WITH order_counts AS (
                SELECT extract(month FROM created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::int AS month,
                       count(*) AS count
                FROM orders WHERE created_at >= :start AND created_at < :end GROUP BY 1
            ), revenue AS (
                SELECT extract(month FROM i.issued_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::int AS month,
                       sum(i.total::numeric) AS total
                FROM invoices i JOIN orders o ON o.id = i.order_id AND o.status = 'COMPLETED'
                WHERE i.issued_at >= :start AND i.issued_at < :end GROUP BY 1
            )
            SELECT m.month, coalesce(o.count, 0) AS order_count, coalesce(r.total, 0) AS revenue
            FROM generate_series(1, 12) AS m(month)
            LEFT JOIN order_counts o USING (month) LEFT JOIN revenue r USING (month)
            ORDER BY m.month
            """;
    private static final String BY_CUSTOMER = """
            SELECT c.id, c.name, count(*) AS count
            FROM orders o JOIN customer_information c ON o.customer_id = c.id
            WHERE o.created_at >= :start AND o.created_at < :end GROUP BY c.id, c.name
            """;
    private static final String BY_EMPLOYEE = """
            SELECT u.id, u.name, count(DISTINCT o.id) AS count
            FROM orders o JOIN order_assignments a ON a.order_id = o.id JOIN users u ON u.id = a.user_id
            WHERE o.created_at >= :start AND o.created_at < :end GROUP BY u.id, u.name
            """;

    private final JdbcClient jdbc;

    @Transactional(readOnly = true)
    public Report report(int year, int month, Group group) {
        if (year < 2000 || year > 9999 || month < 1 || month > 12) {
            throw new IllegalArgumentException("Năm hoặc tháng thống kê không hợp lệ.");
        }
        LocalDate yearStart = LocalDate.of(year, 1, 1);
        LocalDate monthStart = LocalDate.of(year, month, 1);
        List<Month> months = range(MONTHLY, yearStart, yearStart.plusYears(1))
                .query((rs, i) -> new Month(rs.getInt("month"), rs.getLong("order_count"), rs.getBigDecimal("revenue"))).list();
        List<OrderGroup> groups = new ArrayList<>(
                range(group == Group.CUSTOMER ? BY_CUSTOMER : BY_EMPLOYEE, monthStart, monthStart.plusMonths(1))
                        .query((rs, i) -> new OrderGroup(rs.getObject("id", UUID.class), rs.getString("name"), rs.getLong("count"))).list());
        groups.sort(Comparator.comparingLong(OrderGroup::count).reversed().thenComparing(OrderGroup::name));
        return new Report(months, groups);
    }

    private JdbcClient.StatementSpec range(String query, LocalDate start, LocalDate end) {
        return jdbc.sql(query)
                .param("start", start.atStartOfDay(SHOP_ZONE).toInstant().atOffset(ZoneOffset.UTC))
                .param("end", end.atStartOfDay(SHOP_ZONE).toInstant().atOffset(ZoneOffset.UTC));
    }
}
