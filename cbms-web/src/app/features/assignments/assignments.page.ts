import { Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Assignment, Order, User } from '../../core/models/domain.models';
import { errorMessage } from '../../core/error-message';
import { SessionService } from '../auth/session.service';
import { EmployeeApi } from '../employees/employee.api';
import { OrderApi } from '../orders/order.api';

@Component({
  selector: 'app-assignments-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `<header class="page-header">
      <div>
        <h1>Phân công công việc</h1>
        <p>Theo dõi nhân viên phụ trách từng đơn hàng</p>
      </div>
    </header>
    <section class="card">
      <div class="field">
        <label for="assignment-filter">Nhân viên</label
        ><select id="assignment-filter" [formControl]="userId" (change)="load()">
          <option value="">Tất cả nhân viên</option>
          @for (u of users(); track u.id) {
            <option [value]="u.id">
              {{ u.name }}{{ u.status === 'INACTIVE' ? ' (đã nghỉ)' : '' }}
            </option>
          }
        </select>
      </div>
    </section>
    @if (error()) {
      <p class="notice error" role="alert">{{ error() }}</p>
    }
    <section class="card">
      <h2>Danh sách phân công</h2>
      @if (loading()) {
        <p role="status">Đang tải phân công…</p>
      } @else if (!error()) {
        <div class="table-wrap" tabindex="0">
          <table>
            <thead>
              <tr>
                <th>Đơn hàng</th>
                <th>Khách hàng</th>
                <th>Nhân viên</th>
                <th>Công việc</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              @for (row of rows(); track row.assignment.id) {
                <tr>
                  <td>
                    <code>{{ row.order.id.slice(0, 8) }}</code>
                  </td>
                  <td>{{ row.order.customer?.name }}</td>
                  <td>{{ row.assignment.userName }}</td>
                  <td>
                    {{
                      row.assignment.role === 'CREATOR'
                        ? 'Tạo đơn'
                        : row.assignment.role === 'SEWER'
                          ? 'May rèm'
                          : 'Lắp đặt'
                    }}
                  </td>
                  <td>
                    <a class="button secondary" [routerLink]="['/manage/orders', row.order.id]"
                      >Quản lý phân công</a
                    >
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        @if (!rows().length) {
          <p class="empty">Chưa có phân công phù hợp.</p>
        }
      }
    </section>`,
})
export class AssignmentsPage implements OnInit {
  private readonly api = inject(OrderApi);
  private readonly staffApi = inject(EmployeeApi);
  private readonly session = inject(SessionService);
  readonly users = signal<(Pick<User, 'id' | 'name'> & Partial<Pick<User, 'status'>>)[]>([]);
  readonly rows = signal<{ order: Order; assignment: Assignment }[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly userId = new FormControl('', { nonNullable: true });
  ngOnInit(): void {
    void this.load();
  }
  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const canReadStaff = this.session.has('READ_EMPLOYEES');
      const [orders, users] = await Promise.all([
        firstValueFrom(this.api.list({ userId: canReadStaff ? this.userId.value : undefined })),
        canReadStaff ? firstValueFrom(this.staffApi.historyOptions()) : Promise.resolve([]),
      ]);
      this.users.set(
        canReadStaff
          ? users
          : [
              ...new Map(
                orders
                  .flatMap((order) => order.assignments)
                  .map((assignment) => [
                    assignment.userId,
                    { id: assignment.userId, name: assignment.userName },
                  ]),
              ).values(),
            ],
      );
      this.rows.set(
        orders.flatMap((order) =>
          order.assignments
            .filter((a) => !this.userId.value || a.userId === this.userId.value)
            .map((assignment) => ({ order, assignment })),
        ),
      );
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }
}
