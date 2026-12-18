package cbms_backend.order.controller;

import cbms_backend.core.paging.PageQuery;
import cbms_backend.core.paging.PageReader;
import cbms_backend.core.paging.PageResult;
import cbms_backend.core.util.ApiResponse;
import cbms_backend.order.dto.get_order.CurtainResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
public class CurtainPageController {
    private final PageReader reader;

    @GetMapping("/api/v1/curtains/order/{orderId}/page")
    @PreAuthorize("@orderResourceAccess.canReadOrder(authentication, #orderId)")
    public ApiResponse<PageResult<CurtainResponse>> curtains(@PathVariable UUID orderId, PageQuery page) {
        return ApiResponse.success(reader.read(page, CurtainResponse.class, "c.id, c.order.id, c.width, c.height",
                "from Curtain c where c.order.id = :id", "c.id", Map.of("id", orderId)));
    }
}
