package cbms_backend.core.exception;

import cbms_backend.core.util.ApiResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Objects;

@RestControllerAdvice
public class GlobalExceptionHandler {
    @ExceptionHandler(UserAlreadyExistsException.class)
    public ResponseEntity<ApiResponse<Void>> handleUserAlreadyExists( UserAlreadyExistsException ex){
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(ApiResponse.error(ex.getMessage()));
    }
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse<Void>> handleMethodArgumentNotValidException(MethodArgumentNotValidException ex){
        String message = ex.getBindingResult()
                .getFieldErrors()
                .stream()
                .map(FieldError::getDefaultMessage)
                .filter(Objects::nonNull)
                .findFirst()
                .orElse("Validation failed");
        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.error(message));
    }
    @ExceptionHandler(UserNotExistsException.class)
    public ResponseEntity<ApiResponse<Void>> handleUserNotExists(UserNotExistsException ex){
        return ResponseEntity
                .status(HttpStatus.NOT_FOUND)
                .body(ApiResponse.error(ex.getMessage()));
    }
    @ExceptionHandler(InvalidUserCredentialsException.class)
    public ResponseEntity<ApiResponse<Void>> handleInvalidUserCredentials(InvalidUserCredentialsException ex){
        return ResponseEntity
                .status(HttpStatus.UNAUTHORIZED)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(UserAlreadyInactiveException.class)
    public ResponseEntity<ApiResponse<Void>> handleUserAlreadyInactive(UserAlreadyInactiveException ex){
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(UserAlreadyActiveException.class)
    public ResponseEntity<ApiResponse<Void>> handleUserAlreadyActive(UserAlreadyActiveException ex){
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(ApiResponse.error(ex.getMessage()));
    }


    @ExceptionHandler(PermissionAlreadyExistsException.class)
    public ResponseEntity<ApiResponse<Void>> handlePermissionAlreadyExists(PermissionAlreadyExistsException ex) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(RoleAlreadyExistsException.class)
    public ResponseEntity<ApiResponse<Void>> handleRoleAlreadyExists(RoleAlreadyExistsException ex) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(RoleInUseException.class)
    public ResponseEntity<ApiResponse<Void>> handleRoleInUse(RoleInUseException ex) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(PermissionInUseException.class)
    public ResponseEntity<ApiResponse<Void>> handlePermissionInUse(PermissionInUseException ex) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(ApiResponse.error(ex.getMessage()));
    }


    @ExceptionHandler(PermissionNotExistsException.class)
    public ResponseEntity<ApiResponse<Void>> handlePermissionNotExists(PermissionNotExistsException ex) {
        return ResponseEntity
                .status(HttpStatus.NOT_FOUND)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(RoleNotExistsException.class)
    public ResponseEntity<ApiResponse<Void>> handleRoleNotExists(RoleNotExistsException ex) {
        return ResponseEntity
                .status(HttpStatus.NOT_FOUND)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(ResourceInUseException.class)
    public ResponseEntity<ApiResponse<Void>> handleResourceInUse(ResourceInUseException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiResponse<Void>> handleIllegalArgument(IllegalArgumentException ex) {
        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(InvalidInvitationTokenException.class)
    public ResponseEntity<ApiResponse<Void>> handleInvalidInvitationToken(InvalidInvitationTokenException ex) {
        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(InvitationTokenExpiredException.class)
    public ResponseEntity<ApiResponse<Void>> handleInvitationTokenExpired(InvitationTokenExpiredException ex) {
        return ResponseEntity
                .status(HttpStatus.GONE)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(CustomerAlreadyExistsException.class)
    public ResponseEntity<ApiResponse<Void>> handleCustomerAlreadyExists(CustomerAlreadyExistsException ex) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(CustomerNotExistsException.class)
    public ResponseEntity<ApiResponse<Void>> handleCustomerNotExists(CustomerNotExistsException ex) {
        return ResponseEntity
                .status(HttpStatus.NOT_FOUND)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(CustomerAddressAlreadyInactiveException.class)
    public ResponseEntity<ApiResponse<Void>> handleCustomerAddressAlreadyInactive(CustomerAddressAlreadyInactiveException ex) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(CustomerAddressAlreadyActiveException.class)
    public ResponseEntity<ApiResponse<Void>> handleCustomerAddressAlreadyActive(CustomerAddressAlreadyActiveException ex) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(CustomerAddressNotExistsException.class)
    public ResponseEntity<ApiResponse<Void>> handleCustomerAddressNotExists(CustomerAddressNotExistsException ex) {
        return ResponseEntity
                .status(HttpStatus.NOT_FOUND)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(MaterialAlreadyExistsException.class)
    public ResponseEntity<ApiResponse<Void>> handleMaterialAlreadyExists(MaterialAlreadyExistsException ex) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(MaterialNotExistsException.class)
    public ResponseEntity<ApiResponse<Void>> handleMaterialNotExists(MaterialNotExistsException ex) {
        return ResponseEntity
                .status(HttpStatus.NOT_FOUND)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(MaterialInUseException.class)
    public ResponseEntity<ApiResponse<Void>> handleMaterialInUse(MaterialInUseException ex) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(SupplierAlreadyExistsException.class)
    public ResponseEntity<ApiResponse<Void>> handleSupplierAlreadyExists(SupplierAlreadyExistsException ex) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(SupplierNotExistsException.class)
    public ResponseEntity<ApiResponse<Void>> handleSupplierNotExists(SupplierNotExistsException ex) {
        return ResponseEntity
                .status(HttpStatus.NOT_FOUND)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(SupplierInUseException.class)
    public ResponseEntity<ApiResponse<Void>> handleSupplierInUse(SupplierInUseException ex) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(StockMovementNotExistsException.class)
    public ResponseEntity<ApiResponse<Void>> handleStockMovementNotExists(StockMovementNotExistsException ex) {
        return ResponseEntity
                .status(HttpStatus.NOT_FOUND)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(CannotDeleteStockMovementException.class)
    public ResponseEntity<ApiResponse<Void>> handleCannotDeleteStockMovement(CannotDeleteStockMovementException ex) {
        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(OrderNotExistsException.class)
    public ResponseEntity<ApiResponse<Void>> handleOrderNotExists(OrderNotExistsException ex) {
        return ResponseEntity
                .status(HttpStatus.NOT_FOUND)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(CurtainNotExistsException.class)
    public ResponseEntity<ApiResponse<Void>> handleCurtainNotExists(CurtainNotExistsException ex) {
        return ResponseEntity
                .status(HttpStatus.NOT_FOUND)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(OrderAssignmentNotExistsException.class)
    public ResponseEntity<ApiResponse<Void>> handleOrderAssignmentNotExists(OrderAssignmentNotExistsException ex) {
        return ResponseEntity
                .status(HttpStatus.NOT_FOUND)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(OrderAssignmentAlreadyExistsException.class)
    public ResponseEntity<ApiResponse<Void>> handleOrderAssignmentAlreadyExists(OrderAssignmentAlreadyExistsException ex) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(CannotModifyCurtainException.class)
    public ResponseEntity<ApiResponse<Void>> handleCannotModifyCurtain(CannotModifyCurtainException ex) {
        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(CannotDeleteLastCurtainException.class)
    public ResponseEntity<ApiResponse<Void>> handleCannotDeleteLastCurtain(CannotDeleteLastCurtainException ex) {
        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(CannotModifyCreatorAssignmentException.class)
    public ResponseEntity<ApiResponse<Void>> handleCannotModifyCreatorAssignment(CannotModifyCreatorAssignmentException ex) {
        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(CannotDeleteOrderException.class)
    public ResponseEntity<ApiResponse<Void>> handleCannotDeleteOrder(CannotDeleteOrderException ex) {
        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(InsufficientStockException.class)
    public ResponseEntity<ApiResponse<Void>> handleInsufficientStock(InsufficientStockException ex) {
        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(InvoiceAlreadyExistsException.class)
    public ResponseEntity<ApiResponse<Void>> handleInvoiceAlreadyExists(InvoiceAlreadyExistsException ex) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(InvoiceNotExistsException.class)
    public ResponseEntity<ApiResponse<Void>> handleInvoiceNotExists(InvoiceNotExistsException ex) {
        return ResponseEntity
                .status(HttpStatus.NOT_FOUND)
                .body(ApiResponse.error(ex.getMessage()));
    }
}


