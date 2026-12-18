package cbms_backend.core.paging;

import cbms_backend.customer.dto.get_customer.CustomerResponse;
import cbms_backend.customer.entity.CustomerInformation;
import cbms_backend.invoice.dto.InvoiceResponse;
import cbms_backend.user.dto.get_user.GetUserResponse;
import cbms_backend.user.entity.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.UUID;

@Repository
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DirectoryPages {
    private final PageReader reader;

    private static final String CUSTOMERS = """
            from CustomerInformation c where locate(lower(:q), lower(c.name)) > 0
                or locate(:q, c.phone) > 0 or locate(lower(:q), lower(cast(c.id as String))) > 0
            """;

    public record CustomerOption(UUID id, String name, String phone) {}

    public PageResult<CustomerOption> customerOptions(PageQuery page) {
        return reader.read(page, CustomerOption.class, "c.id, c.name, c.phone", CUSTOMERS,
                "c.name, c.id", Map.of("q", page.query()));
    }

    public PageResult<CustomerResponse> customers(PageQuery page) {
        return reader.read(page, CustomerInformation.class, "c", CUSTOMERS,
                "c.name, c.id", Map.of("q", page.query())).map(CustomerResponse::fromEntity);
    }

    public PageResult<GetUserResponse> users(PageQuery page, boolean assignable) {
        String source = assignable
                ? "from User u where u.status = WORKING and locate(lower(:q), lower(u.name)) > 0"
                : "from User u where locate(lower(:q), lower(u.name)) > 0 or locate(:q, u.phone) > 0";
        return reader.read(page, User.class, "u", source, "u.name, u.id", Map.of("q", page.query()))
                .map(GetUserResponse::fromEntity)
                .map(u -> assignable ? new GetUserResponse(u.id(), u.name(), null, u.status(), u.roles()) : u);
    }

    public PageResult<InvoiceResponse> invoices(PageQuery page) {
        return reader.read(page, InvoiceResponse.class, """
                i.id, i.order.id, c.id, c.name, c.phone, i.subtotal, i.taxRate, i.discount, i.total, i.issuedAt
                """, """
                from Invoice i join i.customer c where locate(lower(:q), lower(c.name)) > 0
                    or locate(:q, c.phone) > 0 or locate(lower(:q), lower(cast(i.id as String))) > 0
                    or locate(lower(:q), lower(cast(i.order.id as String))) > 0
                """, "i.issuedAt desc, i.id desc", Map.of("q", page.query()));
    }
}
