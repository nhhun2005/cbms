package cbms_backend.order.service;

import cbms_backend.auth.service.StaffAccess;
import cbms_backend.order.repository.CurtainRepository;
import cbms_backend.order.repository.OrderAssignmentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
@RequiredArgsConstructor
public class OrderResourceAccess {
    private final OrderAssignmentRepository assignments;
    private final CurtainRepository curtains;

    public boolean canReadOrder(Authentication principal, UUID orderId) {
        var staff = StaffAccess.require(principal);
        return staff.managesOrders()
                || assignments.existsByOrderIdAndUserIdAndRoleIn(orderId, staff.id(), staff.workRoles());
    }

    public boolean canReadCurtain(Authentication principal, UUID curtainId) {
        return StaffAccess.require(principal).managesOrders()
                || curtains.findOrderIdById(curtainId).filter(id -> canReadOrder(principal, id)).isPresent();
    }
}
