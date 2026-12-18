package cbms_backend.core.paging;

import cbms_backend.core.util.ApiResponse;
import cbms_backend.customer.dto.get_customer.CustomerResponse;
import cbms_backend.invoice.dto.InvoiceResponse;
import cbms_backend.user.dto.get_user.GetUserResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class DirectoryPageController {
    private final DirectoryPages pages;

    @GetMapping("/customers/options")
    public ApiResponse<PageResult<DirectoryPages.CustomerOption>> customerOptions(PageQuery page) {
        return ApiResponse.success(pages.customerOptions(page));
    }

    @GetMapping("/customers/page")
    public ApiResponse<PageResult<CustomerResponse>> customers(PageQuery page) {
        return ApiResponse.success(pages.customers(page));
    }

    @GetMapping("/users/page")
    public ApiResponse<PageResult<GetUserResponse>> users(PageQuery page) {
        return ApiResponse.success(pages.users(page, false));
    }

    @GetMapping("/users/assignable/page")
    public ApiResponse<PageResult<GetUserResponse>> assignable(PageQuery page) {
        return ApiResponse.success(pages.users(page, true));
    }

    @GetMapping("/invoices/page")
    public ApiResponse<PageResult<InvoiceResponse>> invoices(PageQuery page) {
        return ApiResponse.success(pages.invoices(page));
    }
}
