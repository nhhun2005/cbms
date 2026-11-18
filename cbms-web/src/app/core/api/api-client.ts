import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';

/** A thin envelope adapter; endpoints and business types remain in feature services. */
@Injectable({ providedIn: 'root' })
export class ApiClient {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;
  get<T>(path: string, filters: Record<string, string | number | undefined> = {}) {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(filters))
      if (value !== undefined && value !== '') params = params.set(key, value);
    return this.http
      .get<ApiResponse<T>>(`${this.base}${path}`, { params })
      .pipe(map((response) => response.data));
  }
  post<T>(path: string, body: unknown) {
    return this.http
      .post<ApiResponse<T>>(`${this.base}${path}`, body)
      .pipe(map((response) => response.data));
  }
  put<T>(path: string, body: unknown) {
    return this.http
      .put<ApiResponse<T>>(`${this.base}${path}`, body)
      .pipe(map((response) => response.data));
  }
  patch<T>(path: string, body: unknown = {}) {
    return this.http
      .patch<ApiResponse<T>>(`${this.base}${path}`, body)
      .pipe(map((response) => response.data));
  }
  delete<T = null>(path: string) {
    return this.http
      .delete<ApiResponse<T>>(`${this.base}${path}`)
      .pipe(map((response) => response.data));
  }
}
