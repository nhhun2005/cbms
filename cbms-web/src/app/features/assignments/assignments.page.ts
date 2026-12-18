import { PagedList, ListPager } from '../../shared/paged-list';
import { Component, OnInit, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { SessionService } from '../auth/session.service';
import { EmployeeApi } from '../employees/employee.api';
import { User } from '../../core/models/domain.models';
import { OrderApi } from '../orders/order.api';

@Component({
  selector: 'app-assignments-page',
  imports: [ListPager, ReactiveFormsModule, RouterLink],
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
          }</select
        ><app-list-pager [list]="staff" label="nhân viên" [append]="true" />
      </div>
    </section>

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
              @for (row of rows(); track row.id) {
                <tr>
                  <td>
                    <code>{{ row.orderId.slice(0, 8) }}</code>
                  </td>
                  <td>{{ row.customerName }}</td>
                  <td>{{ row.userName }}</td>
                  <td>
                    {{
                      row.role === 'CREATOR'
                        ? 'Tạo đơn'
                        : row.role === 'SEWER'
                          ? 'May rèm'
                          : 'Lắp đặt'
                    }}
                  </td>
                  <td>
                    <a class="button secondary" [routerLink]="['/manage/orders', row.orderId]"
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
      <app-list-pager [list]="list" label="phân công" />
    </section>`,
})
export class AssignmentsPage implements OnInit {
  private readonly api = inject(OrderApi);
  private readonly session = inject(SessionService);
  private readonly staffApi = inject(EmployeeApi);
  readonly staff = new PagedList<Pick<User, 'id' | 'name'> & Partial<Pick<User, 'status'>>>(
    (page, query) =>
      this.session.has('READ_EMPLOYEES')
        ? this.staffApi.historyOptions(page, query)
        : this.api.assignedEmployees(page, query),
  );
  readonly list = new PagedList((page) => this.api.assignmentsPage(page, this.userId.value));
  readonly users = this.staff.items;
  readonly rows = this.list.items;
  readonly loading = this.list.loading;
  readonly error = this.list.error;
  readonly userId = new FormControl('', { nonNullable: true });
  ngOnInit(): void {
    void this.staff.reload();
    this.load();
  }
  load(): Promise<void> {
    return this.list.reload();
  }
}
