package cbms_backend.statistics;

import cbms_backend.core.util.ApiResponse;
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
}
