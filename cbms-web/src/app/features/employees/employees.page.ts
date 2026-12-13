import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { Invitation, Role, User } from '../../core/models/domain.models';
import { errorMessage } from '../../core/error-message';
import { ConfirmationService } from '../../shared/confirmation.service';
import { nonBlank } from '../../shared/validators';
import { SessionService } from '../auth/session.service';
import { EmployeeApi } from './employee.api';

@Component({
  selector: 'app-employees-page',
  imports: [ReactiveFormsModule, DatePipe],
  templateUrl: './employees.page.html',
})
export class EmployeesPage implements OnInit {
  private readonly api = inject(EmployeeApi);
  private readonly confirm = inject(ConfirmationService);
  readonly users = signal<User[]>([]);
  readonly session = inject(SessionService);
  readonly canManageStaff = computed(() => this.session.has('WRITE_EMPLOYEES'));
  readonly canAssignRoles = computed(() => this.session.has('WRITE_ACCESS_CONTROL'));
  readonly roles = signal<Role[]>([]);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly inviteOpen = signal(false);
  readonly invitation = signal<Invitation | null>(null);
  readonly query = signal('');
  readonly editing = signal<User | null>(null);
  readonly roleUser = signal<User | null>(null);
  readonly filtered = computed(() =>
    this.users().filter((u) =>
      `${u.name} ${u.phone}`.toLocaleLowerCase('vi').includes(this.query().toLocaleLowerCase('vi')),
    ),
  );
  readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [nonBlank, Validators.minLength(2), Validators.maxLength(50)],
    }),
    phone: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^0[0-9]{9}$/)],
    }),
    roleIds: new FormControl<string[]>([], { nonNullable: true, validators: Validators.required }),
  });
  readonly nameForm = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [nonBlank, Validators.minLength(2), Validators.maxLength(50)],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(6), Validators.maxLength(50)],
    }),
  });
  readonly roleId = new FormControl('', { nonNullable: true, validators: Validators.required });
  ngOnInit(): void {
    void this.load();
  }
  search(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }
  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const [users, roles] = await Promise.all([
        firstValueFrom(this.api.list()),
        this.canManageStaff() || this.canAssignRoles()
          ? firstValueFrom(this.api.roleOptions())
          : Promise.resolve([]),
      ]);
      this.users.set(users);
      this.roles.set(roles);
      const selected = this.roleUser();
      if (selected) this.roleUser.set(users.find((u) => u.id === selected.id) ?? null);
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }
  async mutation(action: () => Promise<unknown>, message: string): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.success.set('');
    try {
      await action();
      this.success.set(message);
      await this.load();
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
  async invite(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    if (v.name.trim().length < 2) {
      this.form.controls.name.setErrors({ minlength: true });
      return;
    }
    await this.mutation(async () => {
      this.invitation.set(await firstValueFrom(this.api.invite(v.name.trim(), v.phone, v.roleIds)));
      this.form.reset();
    }, 'Đã tạo liên kết đăng ký.');
  }
  async copy(): Promise<void> {
    const value = this.invitation();
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value.invitationUrl);
      this.success.set('Đã sao chép liên kết.');
    } catch {
      this.error.set('Không thể sao chép. Bạn có thể chọn và sao chép liên kết bên dưới.');
    }
  }
  async toggle(user: User): Promise<void> {
    if (
      await this.confirm.ask(
        user.status === 'WORKING' ? 'Ghi nhận nghỉ việc?' : 'Kích hoạt lại nhân viên?',
        user.name,
        true,
      )
    )
      await this.mutation(
        () => firstValueFrom(this.api.status(user.id, user.status !== 'WORKING')),
        'Đã cập nhật trạng thái nhân viên.',
      );
  }
  editName(user: User): void {
    this.editing.set(user);
    this.nameForm.reset({ name: user.name, password: '' });
  }
  async rename(): Promise<void> {
    const user = this.editing();
    if (!user) return;
    if (this.nameForm.invalid) {
      this.nameForm.markAllAsTouched();
      return;
    }
    const v = this.nameForm.getRawValue();
    await this.mutation(async () => {
      await firstValueFrom(this.api.updateName(user.id, v.name.trim(), v.password));
      this.nameForm.controls.password.reset();
      this.editing.set(null);
    }, 'Đã cập nhật họ tên.');
  }
  async assignRole(): Promise<void> {
    const user = this.roleUser();
    if (!user || this.roleId.invalid) {
      this.roleId.markAsTouched();
      return;
    }
    await this.mutation(
      () => firstValueFrom(this.api.assignRole(user.id, this.roleId.value)),
      'Đã gán vai trò.',
    );
  }
  async removeRole(user: User, role: Role): Promise<void> {
    if (await this.confirm.ask('Gỡ vai trò?', `Gỡ ${role.name} khỏi ${user.name}?`, true))
      await this.mutation(
        () => firstValueFrom(this.api.removeRole(user.id, role.id)),
        'Đã gỡ vai trò.',
      );
  }
}
