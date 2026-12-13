package cbms_backend.material.dto.update_material;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record CorrectStockRequest(
        @NotNull @PositiveOrZero Double quantity,
        @NotBlank @Size(max = 255) String reason
) {}
