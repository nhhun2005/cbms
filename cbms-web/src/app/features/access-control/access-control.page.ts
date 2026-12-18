import { SessionService } from '../auth/session.service';
import { ListPager, PagedList } from '../../shared/paged-list';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { Permission, Role } from '../../core/models/domain.models';
import { errorMessage } from '../../core/error-message';
import { EmployeeApi } from '../employees/employee.api';
import { ConfirmationService } from '../../shared/confirmation.service';
import { nonBlank } from '../../shared/validators';

@Component({
  selector: 'app-access-control-page',
  imports: [ListPager, ReactiveFormsModule],
  templateUrl: './access-control.page.html',
})
export class AccessControlPage implements OnInit {
  readonly canWrite = () => this.session.has('WRITE_ACCESS_CONTROL');
  private readonly session = inject(SessionService);
  private readonly api = inject(EmployeeApi);
  private readonly confirm = inject(ConfirmationService);
  readonly roleList = new PagedList((page, query) => this.api.roles(page, query));
  readonly roles = this.roleList.items;
  readonly permissionList = new PagedList((page, query) => this.api.permissions(page, query));
  readonly permissions = this.permissionList.items;
  readonly selected = signal<Role | null>(null);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly roleName = new FormControl('', {
    nonNullable: true,
    validators: [nonBlank, Validators.pattern(/^\s*\S.*\S\s*$/), Validators.maxLength(50)],
  });
  readonly permissionName = new FormControl('', {
    nonNullable: true,
    validators: [nonBlank, Validators.pattern(/^\s*\S.*\S\s*$/), Validators.maxLength(100)],
  });
  ngOnInit(): void {
    void this.load();
  }
  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      await Promise.all([this.roleList.load(), this.permissionList.load()]);
      const selected = this.selected();
      if (selected) this.selected.set(this.roles().find((r) => r.id === selected.id) ?? null);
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
  async createRole(): Promise<void> {
    if (this.roleName.invalid) {
      this.roleName.markAsTouched();
      return;
    }
    await this.mutation(async () => {
      await firstValueFrom(this.api.createRole(this.roleName.value.trim(), []));
      this.roleName.reset();
    }, 'Đã tạo vai trò.');
  }
  async createPermission(): Promise<void> {
    if (this.permissionName.invalid) {
      this.permissionName.markAsTouched();
      return;
    }
    await this.mutation(async () => {
      await firstValueFrom(this.api.createPermission(this.permissionName.value.trim()));
      this.permissionName.reset();
    }, 'Đã tạo quyền.');
  }
  hasPermission(role: Role, id: string): boolean {
    return role.permissions?.some((p) => p.id === id) ?? false;
  }
  async togglePermission(role: Role, permission: Permission): Promise<void> {
    const assigned = this.hasPermission(role, permission.id);
    if (
      !(await this.confirm.ask(
        assigned ? 'Gỡ quyền?' : 'Gán quyền?',
        `${permission.name} · ${role.name}`,
        assigned,
      ))
    )
      return;
    await this.mutation(
      () =>
        firstValueFrom(
          assigned
            ? this.api.removePermission(role.id, permission.id)
            : this.api.assignPermission(role.id, permission.id),
        ),
      'Đã cập nhật quyền của vai trò.',
    );
  }
  async deleteRole(role: Role): Promise<void> {
    if (
      await this.confirm.ask(
        'Xóa vai trò?',
        `Xóa ${role.name}? Vai trò còn được gán cho nhân viên sẽ không thể xóa.`,
        true,
      )
    )
      await this.mutation(() => firstValueFrom(this.api.deleteRole(role.id)), 'Đã xóa vai trò.');
  }
  async deletePermission(permission: Permission): Promise<void> {
    if (
      await this.confirm.ask(
        'Xóa quyền?',
        `Xóa ${permission.name}? Quyền đang thuộc vai trò sẽ không thể xóa.`,
        true,
      )
    )
      await this.mutation(
        () => firstValueFrom(this.api.deletePermission(permission.id)),
        'Đã xóa quyền.',
      );
  }
}
