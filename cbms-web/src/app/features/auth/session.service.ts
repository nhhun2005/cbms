import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_BASE_URL } from '../../core/api-base-url';
import { ApiResponse } from '../../core/models/api-response.model';
import { canAccess, landingPage, staffKinds, WorkspaceArea } from './access-policy';

export interface SessionUser {
  id: string;
  name: string;
  phone: string;
  status: 'WORKING' | 'INACTIVE';
  roles: string[];
  permissions: string[];
}
interface CsrfToken {
  token: string;
  headerName: string;
}

@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly http = inject(HttpClient);
  private readonly base = `${inject(API_BASE_URL)}/auth`;
  readonly user = signal<SessionUser | null>(null);
  // A redirect from mobile startup has already checked this session on the server.
  readonly checkedLanding = Symbol('checkedLanding');
  readonly ready = signal(false);
  readonly authenticated = computed(() => this.user()?.status === 'WORKING');
  private restoration: Promise<void> | null = null;
  private csrfRequest: Promise<HttpHeaders> | null = null;

  async restore(): Promise<void> {
    if (this.ready()) return;
    if (!this.restoration) {
      this.restoration = firstValueFrom(
        this.http.get<ApiResponse<SessionUser>>(`${this.base}/me`, { withCredentials: true }),
      )
        .then((response) => {
          this.user.set(response.data);
        })
        .catch((error: unknown) => {
          // Only a confirmed expired session is anonymous; network/server errors must remain visible.
          if (
            typeof error === 'object' &&
            error !== null &&
            'status' in error &&
            error.status === 401
          )
            this.user.set(null);
          else throw error;
        })
        .then(() => {
          this.ready.set(true);
        })
        .finally(() => {
          this.restoration = null;
        });
    }
    return this.restoration;
  }

  async login(phone: string, password: string): Promise<SessionUser> {
    const headers = await this.csrfHeaders();
    const response = await firstValueFrom(
      this.http.post<ApiResponse<SessionUser>>(
        `${this.base}/login`,
        { phone, password },
        { withCredentials: true, headers },
      ),
    );
    this.user.set(response.data);
    this.ready.set(true);
    return response.data;
  }

  async refresh(): Promise<void> {
    this.ready.set(false);
    await this.restore();
  }

  async logout(): Promise<void> {
    const headers = await this.csrfHeaders();
    await firstValueFrom(
      this.http.post<ApiResponse<null>>(
        `${this.base}/logout`,
        {},
        { withCredentials: true, headers },
      ),
    );
    this.expire();
  }

  expire(): void {
    this.user.set(null);
    this.ready.set(true);
  }
  can(area: WorkspaceArea): boolean {
    return canAccess(this.user()?.roles ?? [], area, this.user()?.permissions ?? []);
  }
  landing(): string {
    return landingPage(this.user()?.roles ?? [], this.user()?.permissions ?? []);
  }

  has(permission: string): boolean {
    return this.user()?.permissions.includes(permission) ?? false;
  }

  managesOrders(): boolean {
    return staffKinds(this.user()?.roles ?? []).some(
      (kind) => kind === 'owner' || kind === 'receptionist',
    );
  }

  isSewer(): boolean {
    return staffKinds(this.user()?.roles ?? []).includes('sewer');
  }

  csrfHeaders(): Promise<HttpHeaders> {
    this.csrfRequest ??= firstValueFrom(
      this.http.get<ApiResponse<CsrfToken>>(`${this.base}/csrf`, { withCredentials: true }),
    )
      .then(({ data }) => new HttpHeaders().set(data.headerName, data.token))
      .finally(() => {
        this.csrfRequest = null;
      });
    return this.csrfRequest;
  }
}
