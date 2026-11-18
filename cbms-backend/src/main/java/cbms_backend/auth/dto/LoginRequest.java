package cbms_backend.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record LoginRequest(
        @NotBlank @Pattern(regexp = "0[0-9]{9}") String phone,
        @NotBlank @Size(min = 6, max = 50) String password
) {}
