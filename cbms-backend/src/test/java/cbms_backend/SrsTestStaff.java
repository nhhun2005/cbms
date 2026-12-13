package cbms_backend;

import cbms_backend.auth.dto.SessionUserResponse;
import cbms_backend.auth.service.StaffAccess;
import cbms_backend.user.entity.UserStatus;

import java.util.Set;
import java.util.UUID;

public final class SrsTestStaff {
    private SrsTestStaff() {}

    public static StaffAccess owner() {
        return staff(UUID.randomUUID(), "Chủ tiệm");
    }

    public static StaffAccess staff(UUID id, String role) {
        return new StaffAccess(new SessionUserResponse(id, "Nhân viên thử nghiệm", "0901234567", UserStatus.WORKING,
                Set.of(role), Set.of()));
    }
}
