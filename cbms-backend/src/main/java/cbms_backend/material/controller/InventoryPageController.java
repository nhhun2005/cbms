package cbms_backend.material.controller;

import cbms_backend.core.paging.PageQuery;
import cbms_backend.core.paging.PageResult;
import cbms_backend.core.util.ApiResponse;
import cbms_backend.material.entity.StockMovementType;
import cbms_backend.material.repository.InventoryPages;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class InventoryPageController {
    private final InventoryPages pages;

    @GetMapping("/materials/page")
    public ApiResponse<PageResult<InventoryPages.MaterialRow>> materials(PageQuery page) {
        return ApiResponse.success(pages.materials(page));
    }

    @GetMapping("/suppliers/page")
    public ApiResponse<PageResult<InventoryPages.SupplierRow>> suppliers(PageQuery page) {
        return ApiResponse.success(pages.suppliers(page));
    }

    @GetMapping("/stock-movements/sources")
    public ApiResponse<PageResult<InventoryPages.Source>> sources(PageQuery page) {
        return ApiResponse.success(pages.sources(page));
    }

    @GetMapping("/stock-movements/history/page")
    public ApiResponse<PageResult<InventoryPages.Movement>> history(PageQuery page,
            @RequestParam(required = false) StockMovementType type,
            @RequestParam(required = false) UUID materialId,
            @RequestParam(required = false) UUID supplierId,
            @RequestParam(required = false) Instant from,
            @RequestParam(required = false) Instant to) {
        return ApiResponse.success(pages.history(page, type, materialId, supplierId, from, to));
    }
}
