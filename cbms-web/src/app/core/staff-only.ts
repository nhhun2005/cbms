import { InjectionToken } from '@angular/core';

export const STAFF_ONLY = new InjectionToken<boolean>('Staff-only application', {
  factory: () => false,
});
