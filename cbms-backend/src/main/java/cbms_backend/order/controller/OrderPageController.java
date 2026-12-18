package cbms_backend.order.controller;

import cbms_backend.auth.service.StaffAccess;
import cbms_backend.core.paging.PageQuery;
import cbms_backend.core.paging.PageResult;
import cbms_backend.core.util.ApiResponse;
import cbms_backend.order.repository.OrderPages;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/orders")
@RequiredArgsConstructor
public class OrderPageController {
    private final OrderPages pages;

    @GetMapping("/assignments/page")
    public ApiResponse<PageResult<OrderPages.Assignment>> assignments(PageQuery page,
            @RequestParam(required = false) UUID userId, @RequestParam(required = false) UUID orderId) {
        return ApiResponse.success(pages.assignments(page, userId, orderId));
    }

    @GetMapping("/assignments/employees")
    public ApiResponse<PageResult<OrderPages.Employee>> employees(PageQuery page) {
        return ApiResponse.success(pages.employees(page));
    }

    @GetMapping("/work")
    public ApiResponse<PageResult<OrderPages.Job>> work(PageQuery page, Authentication authentication) {
        return ApiResponse.success(pages.jobs(page, StaffAccess.require(authentication)));
    }

    @GetMapping("/stock-options")
    public ApiResponse<PageResult<OrderPages.Option>> stock(PageQuery page, Authentication authentication) {
        return ApiResponse.success(pages.stockOrders(page, StaffAccess.require(authentication)));
    }

    @GetMapping("/billable")
    public ApiResponse<PageResult<OrderPages.Option>> billable(PageQuery page, Authentication authentication) {
        if (!StaffAccess.require(authentication).has("READ_INVOICES")) {
            throw new AccessDeniedException("Missing invoice permission");
        }
        return ApiResponse.success(pages.billable(page));
    }
}
