package cbms_backend.core.paging;

import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.Map;

@Repository
@RequiredArgsConstructor
public class PageReader {
    private final EntityManager em;

    // Only fixed HQL fragments from repositories. Bind all request values, including search text.
    public <T> PageResult<T> read(PageQuery page, Class<T> type, String projection, String source,
                                  String ordering, Map<String, ?> params) {
        var rows = em.createQuery("select " + projection + " " + source + " order by " + ordering, type);
        params.forEach(rows::setParameter);
        int offset = page.page() * page.size();
        var data = rows.setFirstResult(offset).setMaxResults(page.size()).getResultList();
        long total = (long) offset + data.size();
        if (data.size() == page.size() || (offset > 0 && data.isEmpty())) {
            var count = em.createQuery("select count(*) " + source, Long.class);
            params.forEach((name, value) -> {
                if (count.getParameters().stream().anyMatch(p -> name.equals(p.getName()))) {
                    count.setParameter(name, value);
                }
            });
            total = count.getSingleResult();
        }
        return new PageResult<>(data, total, (int) Math.ceilDiv(total, page.size()), page.page());
    }
}
