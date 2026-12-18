package cbms_backend.core.paging;

import cbms_backend.core.util.ApiResponse;
import cbms_backend.customer.dto.get_customer.CustomerResponse;
import cbms_backend.invoice.dto.InvoiceResponse;
import cbms_backend.user.dto.get_user.GetUserResponse;
import cbms_backend.user.dto.permission.PermissionResponse;
import cbms_backend.user.dto.role.RoleResponse;
import lombok.RequiredArgsConstructor;

import java.util.UUID;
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

    @GetMapping("/roles/page")
    public ApiResponse<PageResult<RoleResponse>> roles(PageQuery page) {
        return ApiResponse.success(pages.roles(page, null));
    }

    @GetMapping("/users/{id}/roles/page")
    public ApiResponse<PageResult<RoleResponse>> userRoles(PageQuery page, @PathVariable UUID id) {
        return ApiResponse.success(pages.roles(page, id));
    }

    @GetMapping("/users/role-options/page")
    public ApiResponse<PageResult<DirectoryPages.RoleOption>> roleOptions(PageQuery page) {
        return ApiResponse.success(pages.roleOptions(page));
    }

    @GetMapping("/permissions/page")
    public ApiResponse<PageResult<PermissionResponse>> permissions(PageQuery page) {
        return ApiResponse.success(pages.permissions(page, null));
    }

    @GetMapping("/roles/{id}/permissions/page")
    public ApiResponse<PageResult<PermissionResponse>> rolePermissions(PageQuery page, @PathVariable UUID id) {
        return ApiResponse.success(pages.permissions(page, id));
    }

    @GetMapping("/invoices/page")
    public ApiResponse<PageResult<InvoiceResponse>> invoices(PageQuery page, @RequestParam(required = false) UUID customerId) {
        return ApiResponse.success(pages.invoices(page, customerId));
    }
}
