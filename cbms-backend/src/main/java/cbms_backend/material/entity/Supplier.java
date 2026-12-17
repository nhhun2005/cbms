package cbms_backend.material.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.Objects;
import java.util.UUID;

@NoArgsConstructor
@AllArgsConstructor
@Getter
@Setter
@Entity
@Table(name = "suppliers")
public class Supplier {
    private static final String LOCAL_PART = "(?=[^@]{1,64}@)[a-zA-Z0-9_%+-]+(?:\\.[a-zA-Z0-9_%+-]+)*";
    private static final String DOMAIN_LABEL = "[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?";
    public static final String CONTACT_PATTERN =
            "^(?:0[0-9]{9}|" + LOCAL_PART + "@(?:" + DOMAIN_LABEL + "\\.)+[a-zA-Z]{2,63})$";

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @NotBlank(message = "Supplier name must not be blank")
    @Size(max = 100, message = "Supplier name must not exceed 100 characters")
    @Column(nullable = false, length = 100)
    private String name;

    @NotBlank(message = "Contact must not be blank")
    @Size(max = 100, message = "Contact must not exceed 100 characters")
    @Pattern(
            regexp = Supplier.CONTACT_PATTERN,
            message = "Contact must be a valid email or Vietnamese phone number"
    )
    @Column(nullable = false, length = 100)
    private String contact;

    public Supplier(String name, String contact) {
        this.name = name;
        this.contact = contact;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof Supplier other)) return false;
        return id != null && Objects.equals(id, other.id);
    }

    @Override
    public int hashCode() {
        return getClass().hashCode();
    }
}
