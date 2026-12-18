package cbms_backend.customer.dto.update_address;

import cbms_backend.customer.entity.AddressType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateCustomerAddressRequest(
        @NotNull(message = "Address type must not be null")
        AddressType type,

        @NotBlank(message = "Address must not be blank")
        @Size(max = 255, message = "Address must not exceed 255 characters")
        String address
) {
}
