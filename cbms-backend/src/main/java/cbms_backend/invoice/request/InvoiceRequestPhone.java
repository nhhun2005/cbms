package cbms_backend.invoice.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record InvoiceRequestPhone(
        @NotBlank(message = "Phone must not be blank")
        @Pattern(regexp = "0[0-9]{9}", message = "Phone must contain 10 digits starting with 0")
        String phone
) {}
