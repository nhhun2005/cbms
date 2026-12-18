package cbms_backend.statistics;

import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import cbms_backend.core.paging.PageQuery;
import cbms_backend.core.paging.PageResult;
import org.springframework.jdbc.core.RowMapper;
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

    private static final RowMapper<OrderGroup> GROUP_ROW = (rs, i) ->
            new OrderGroup(rs.getObject("id", UUID.class), rs.getString("name"), rs.getLong("count"));
    private static final String ORDER = " order by count desc, name, id";

    @Transactional(readOnly = true)
    public Report report(int year, int month, Group group) {
        var start = monthStart(year, month);
        var groups = range(groupSql(group) + ORDER, start, start.plusMonths(1)).query(GROUP_ROW).list();
        return new Report(months(year), groups);
    }

    public List<Month> months(int year) {
        var start = monthStart(year, 1);
        return range(MONTHLY, start, start.plusYears(1))
                .query((rs, i) -> new Month(rs.getInt("month"), rs.getLong("order_count"),
                        rs.getBigDecimal("revenue"))).list();
    }

    @Transactional(readOnly = true)
    public PageResult<OrderGroup> groups(int year, int month, Group group, PageQuery page) {
        var start = monthStart(year, month);
        var end = start.plusMonths(1);
        String sql = groupSql(group);
        var rows = range(sql + ORDER + " limit :size offset :offset", start, end)
                .param("size", page.size()).param("offset", page.page() * page.size())
                .query(GROUP_ROW).list();
        long total = page.page() == 0 && rows.size() < page.size() ? rows.size()
                : range("select count(*) from (" + sql + ") grouped", start, end).query(Long.class).single();
        return new PageResult<>(rows, total, (int) Math.ceilDiv(total, page.size()), page.page());
    }

    private String groupSql(Group group) {
        return group == Group.CUSTOMER ? BY_CUSTOMER : BY_EMPLOYEE;
    }

    private LocalDate monthStart(int year, int month) {
        if (year < 2000 || year > 9999 || month < 1 || month > 12) {
            throw new IllegalArgumentException("Năm hoặc tháng thống kê không hợp lệ.");
        }
        return LocalDate.of(year, month, 1);
    }

    private JdbcClient.StatementSpec range(String query, LocalDate start, LocalDate end) {
        return jdbc.sql(query)
                .param("start", start.atStartOfDay(SHOP_ZONE).toInstant().atOffset(ZoneOffset.UTC))
                .param("end", end.atStartOfDay(SHOP_ZONE).toInstant().atOffset(ZoneOffset.UTC));
    }
}
