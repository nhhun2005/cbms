// Use source-relative imports here so Angular compiles the local package's templates
// in both APK builds and unit tests (Vitest externalizes bare package imports).
export { apiInterceptor } from '../../node_modules/@cbms/ui/app/core/api/api.interceptor';
export { API_BASE_URL } from '../../node_modules/@cbms/ui/app/core/api-base-url';
export { STAFF_ONLY } from '../../node_modules/@cbms/ui/app/core/staff-only';
export { staffRoutes } from '../../node_modules/@cbms/ui/app/staff.routes';
export { SessionService } from '../../node_modules/@cbms/ui/app/features/auth/session.service';
export { ConfirmationDialogComponent } from '../../node_modules/@cbms/ui/app/shared/confirmation-dialog.component';
export { ConfirmationService } from '../../node_modules/@cbms/ui/app/shared/confirmation.service';
