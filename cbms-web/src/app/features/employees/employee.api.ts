import { Injectable, inject } from '@angular/core';
import { SessionService } from '../auth/session.service';
import { ApiClient } from '../../core/api/api-client';
import { Invitation, Permission, Role, User } from '../../core/models/domain.models';
@Injectable({ providedIn: 'root' })
export class EmployeeApi {
  private readonly api = inject(ApiClient);
  private readonly session = inject(SessionService);

  historyOptions() {
    return this.session.can('employees') ? this.list() : this.assignable();
  }
  list() {
    return this.api.get<User[]>('/users');
  }
  assignable() {
    return this.api.get<User[]>('/users/assignable');
  }
  updateOwnName(name: string, password: string) {
    return this.api.patch<null>('/auth/me/name', { name, password });
  }
  updateName(id: string, name: string, password: string) {
    return this.api.patch<null>(`/users/${id}`, { name, password });
  }
  status(id: string, active: boolean) {
    return this.api.patch<null>(`/users/${id}/${active ? 'enable' : 'disable'}`);
  }
  invite(name: string, phone: string, roleIds: string[]) {
    return this.api.post<Invitation>('/invitations', { name, phone, roleIds });
  }
  roleOptions() {
    return this.api.get<Role[]>('/users/role-options');
  }
  roles() {
    return this.api.get<Role[]>('/roles');
  }
  permissions() {
    return this.api.get<Permission[]>('/permissions');
  }
  createRole(name: string, permissionIds: string[]) {
    return this.api.post<Role>('/roles', { name, permissionIds });
  }
  createPermission(name: string) {
    return this.api.post<Permission>('/permissions', { name });
  }
  deleteRole(id: string) {
    return this.api.delete(`/roles/${id}`);
  }
  deletePermission(id: string) {
    return this.api.delete(`/permissions/${id}`);
  }
  assignRole(userId: string, roleId: string) {
    return this.api.post<User>(`/users/${userId}/roles/${roleId}`, {});
  }
  removeRole(userId: string, roleId: string) {
    return this.api.delete<User>(`/users/${userId}/roles/${roleId}`);
  }
  assignPermission(roleId: string, permissionId: string) {
    return this.api.post<Role>(`/roles/${roleId}/permissions/${permissionId}`, {});
  }
  removePermission(roleId: string, permissionId: string) {
    return this.api.delete<Role>(`/roles/${roleId}/permissions/${permissionId}`);
  }
}
