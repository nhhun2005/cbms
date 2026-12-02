package cbms_backend.customerportal.dto;

import java.util.UUID;

public record CustomerCurtainResponse(
        UUID id,
        Double width,
        Double height
) {}
