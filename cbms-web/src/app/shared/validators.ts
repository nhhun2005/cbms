import { AbstractControl, ValidationErrors } from '@angular/forms';
export function positiveNumber(control: AbstractControl): ValidationErrors | null {
  return typeof control.value === 'number' && Number.isFinite(control.value) && control.value > 0
    ? null
    : { positiveNumber: true };
}
export function nonNegativeNumber(control: AbstractControl): ValidationErrors | null {
  return typeof control.value === 'number' && Number.isFinite(control.value) && control.value >= 0
    ? null
    : { nonNegativeNumber: true };
}
export function nonBlank(control: AbstractControl): ValidationErrors | null {
  return typeof control.value === 'string' && control.value.trim() ? null : { required: true };
}
