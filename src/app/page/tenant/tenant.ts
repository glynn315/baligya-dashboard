import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { AdminApi } from '../../Services/admin-api';
import {
  Module,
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
  readonly modules = signal<Module[]>([]);

  readonly search = signal('');
  readonly statusFilter = signal<TenantStatus | ''>('');
  readonly busyId = signal<number | null>(null);

  // Per-tenant module editor
  readonly editingModulesFor = signal<TenantModel | null>(null);
  readonly moduleDraft = signal<string[]>([]);
  readonly savingModules = signal(false);

  readonly activeModules = computed(() => this.modules().filter((m) => m.is_active));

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
    this.api.listModules().subscribe({ next: (m) => this.modules.set(m) });
  }

  planName(t: TenantModel): string {
    return t.subscription_plan?.display_name ?? '—';
  }

  moduleLabel(name: string): string {
    return this.modules().find((m) => m.name === name)?.display_name ?? name;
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

  // ─── Module editor ──────────────────────────────────────────────────────────

  openModules(t: TenantModel): void {
    this.moduleDraft.set([...(t.modules ?? [])]);
    this.editingModulesFor.set(t);
  }

  closeModules(): void {
    if (this.savingModules()) return;
    this.editingModulesFor.set(null);
  }

  isModuleChecked(name: string): boolean {
    return this.moduleDraft().includes(name);
  }

  toggleModule(name: string, checked: boolean): void {
    this.moduleDraft.update((list) =>
      checked ? [...new Set([...list, name])] : list.filter((n) => n !== name),
    );
  }

  saveModules(): void {
    const t = this.editingModulesFor();
    if (!t) return;
    this.savingModules.set(true);
    this.api.updateTenantModules(t.id, this.moduleDraft()).subscribe({
      next: (updated) => {
        this.applyUpdate(updated);
        this.savingModules.set(false);
        this.editingModulesFor.set(null);
      },
      error: (err) => {
        alert(this.readError(err));
        this.savingModules.set(false);
      },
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
    if (err?.status === 401) return 'Session expired — please sign in again.';
    if (err?.status === 403) return 'Forbidden — admin access required.';
    if (err?.status === 0) return 'Cannot reach the API at localhost:8000.';
    return err?.message ?? 'Request failed';
  }
}
