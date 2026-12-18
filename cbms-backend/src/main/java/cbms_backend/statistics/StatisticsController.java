package cbms_backend.statistics;

import cbms_backend.core.util.ApiResponse;
import cbms_backend.core.paging.PageQuery;
import cbms_backend.core.paging.PageResult;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/statistics")
@RequiredArgsConstructor
public class StatisticsController {
    private final StatisticsService statistics;

    @GetMapping
    public ApiResponse<StatisticsService.Report> get(@RequestParam int year, @RequestParam int month,
            @RequestParam StatisticsService.Group group) {
        return ApiResponse.success(statistics.report(year, month, group));
    }

    @GetMapping("/months")
    public ApiResponse<List<StatisticsService.Month>> months(@RequestParam int year) {
        return ApiResponse.success(statistics.months(year));
    }

    @GetMapping("/groups/page")
    public ApiResponse<PageResult<StatisticsService.OrderGroup>> groups(@RequestParam int year,
            @RequestParam int month, @RequestParam StatisticsService.Group group, PageQuery page) {
        return ApiResponse.success(statistics.groups(year, month, group, page));
    }
}
