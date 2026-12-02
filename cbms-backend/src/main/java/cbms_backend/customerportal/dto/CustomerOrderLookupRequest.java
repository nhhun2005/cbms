package cbms_backend.customerportal.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record CustomerOrderLookupRequest(
        @NotBlank(message = "Phone must not be blank")
        @Pattern(regexp = "0[0-9]{9}", message = "Phone must be a valid Vietnamese phone number")
        String phone
) {}
