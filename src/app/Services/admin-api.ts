import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from '../../environments/environment.development';
import {
  ApiSuccess,
  Invoice,
  InvoiceStatus,
  PaginationMeta,
  SubscriptionPlan,
  Tenant,
  TenantStatus,
} from './admin-api.types';

export interface Paginated<T> {
  data: T[];
  meta?: PaginationMeta;
}

@Injectable({ providedIn: 'root' })
export class AdminApi {
  private http = inject(HttpClient);
  private base = environment.apiUrl;

  // ─── Tenants ────────────────────────────────────────────────────────────────

  listTenants(opts: {
    status?: TenantStatus;
    search?: string;
    per_page?: number;
    page?: number;
  } = {}): Observable<Paginated<Tenant>> {
    let params = new HttpParams();
    if (opts.status) params = params.set('status', opts.status);
    if (opts.search) params = params.set('search', opts.search);
    if (opts.per_page) params = params.set('per_page', String(opts.per_page));
    if (opts.page) params = params.set('page', String(opts.page));

    return this.http
      .get<ApiSuccess<Tenant[]>>(`${this.base}/admin/tenants`, { params })
      .pipe(map((r) => ({ data: r.data, meta: r.meta })));
  }

  showTenant(id: number): Observable<Tenant> {
    return this.http
      .get<ApiSuccess<Tenant>>(`${this.base}/admin/tenants/${id}`)
      .pipe(map((r) => r.data));
  }

  verifyTenant(id: number): Observable<Tenant> {
    return this.http
      .post<ApiSuccess<Tenant>>(`${this.base}/admin/tenants/${id}/verify`, {})
      .pipe(map((r) => r.data));
  }

  suspendTenant(id: number): Observable<Tenant> {
    return this.http
      .post<ApiSuccess<Tenant>>(`${this.base}/admin/tenants/${id}/suspend`, {})
      .pipe(map((r) => r.data));
  }

  assignSubscription(
    id: number,
    payload: { subscription_plan_id: number; ends_at?: string | null }
  ): Observable<Tenant> {
    return this.http
      .post<ApiSuccess<Tenant>>(`${this.base}/admin/tenants/${id}/subscription`, payload)
      .pipe(map((r) => r.data));
  }

  // ─── Plans ──────────────────────────────────────────────────────────────────

  listPlans(): Observable<SubscriptionPlan[]> {
    return this.http
      .get<ApiSuccess<SubscriptionPlan[]>>(`${this.base}/admin/plans`)
      .pipe(map((r) => r.data));
  }

  // ─── Invoices ───────────────────────────────────────────────────────────────

  listInvoices(opts: {
    status?: InvoiceStatus;
    tenant_id?: number;
    per_page?: number;
    page?: number;
  } = {}): Observable<Paginated<Invoice>> {
    let params = new HttpParams();
    if (opts.status) params = params.set('status', opts.status);
    if (opts.tenant_id) params = params.set('tenant_id', String(opts.tenant_id));
    if (opts.per_page) params = params.set('per_page', String(opts.per_page));
    if (opts.page) params = params.set('page', String(opts.page));

    return this.http
      .get<ApiSuccess<Invoice[]>>(`${this.base}/admin/invoices`, { params })
      .pipe(map((r) => ({ data: r.data, meta: r.meta })));
  }

  verifyInvoice(id: number, actualReference?: string): Observable<Invoice> {
    return this.http
      .post<ApiSuccess<Invoice>>(`${this.base}/admin/invoices/${id}/verify`, {
        actual_reference_number: actualReference ?? null,
      })
      .pipe(map((r) => r.data));
  }

  rejectInvoice(id: number, reason?: string): Observable<Invoice> {
    return this.http
      .post<ApiSuccess<Invoice>>(`${this.base}/admin/invoices/${id}/reject`, {
        reason: reason ?? null,
      })
      .pipe(map((r) => r.data));
  }
}
