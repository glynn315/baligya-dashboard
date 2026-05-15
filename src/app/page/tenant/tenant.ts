import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { AdminApi } from '../../Services/admin-api';
import {
  SubscriptionPlan,
  Tenant as TenantModel,
  TenantStatus,
} from '../../Services/admin-api.types';

@Component({
  selector: 'app-tenant',
  imports: [CommonModule, FormsModule],
  templateUrl: './tenant.html',
  styleUrl: './tenant.css',
})
export class Tenant implements OnInit {
  private api = inject(AdminApi);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly tenants = signal<TenantModel[]>([]);
  readonly plans = signal<SubscriptionPlan[]>([]);

  readonly search = signal('');
  readonly statusFilter = signal<TenantStatus | ''>('');
  readonly busyId = signal<number | null>(null);

  readonly filtered = computed(() => {
    const term = this.search().trim().toLowerCase();
    const status = this.statusFilter();
    return this.tenants().filter((t) => {
      if (status && t.status !== status) return false;
      if (term && !`${t.name} ${t.email}`.toLowerCase().includes(term)) return false;
      return true;
    });
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.listTenants({ per_page: 100 }).subscribe({
      next: (res) => {
        this.tenants.set(res.data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(this.readError(err));
        this.loading.set(false);
      },
    });
    this.api.listPlans().subscribe({ next: (p) => this.plans.set(p) });
  }

  verify(t: TenantModel): void {
    if (!confirm(`Verify tenant "${t.name}"?`)) return;
    this.busyId.set(t.id);
    this.api.verifyTenant(t.id).subscribe({
      next: (updated) => this.applyUpdate(updated),
      error: (err) => { alert(this.readError(err)); this.busyId.set(null); },
    });
  }

  suspend(t: TenantModel): void {
    if (!confirm(`Suspend tenant "${t.name}"?`)) return;
    this.busyId.set(t.id);
    this.api.suspendTenant(t.id).subscribe({
      next: (updated) => this.applyUpdate(updated),
      error: (err) => { alert(this.readError(err)); this.busyId.set(null); },
    });
  }

  assignPlan(t: TenantModel, planId: string): void {
    const id = Number(planId);
    if (!id) return;
    this.busyId.set(t.id);
    this.api.assignSubscription(t.id, { subscription_plan_id: id }).subscribe({
      next: (updated) => this.applyUpdate(updated),
      error: (err) => { alert(this.readError(err)); this.busyId.set(null); },
    });
  }

  private applyUpdate(updated: TenantModel): void {
    this.tenants.update((list) => list.map((x) => (x.id === updated.id ? updated : x)));
    this.busyId.set(null);
  }

  formatDate(iso: string | null): string {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  private readError(err: any): string {
    if (err?.error?.message) return err.error.message;
    if (err?.status === 401) return 'Unauthorized — paste your admin token.';
    if (err?.status === 403) return 'Forbidden — token is not an admin.';
    if (err?.status === 0) return 'Cannot reach API at localhost:8000.';
    return err?.message ?? 'Request failed';
  }
}
