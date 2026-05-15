import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { forkJoin } from 'rxjs';

import { AdminApi } from '../../Services/admin-api';
import { Invoice, SubscriptionPlan, Tenant } from '../../Services/admin-api.types';

interface KpiCard {
  label: string;
  value: string;
  hint: string;
  variant: 'emerald' | 'plain';
}

interface PlanCount {
  plan: SubscriptionPlan;
  count: number;
  percent: number;
}

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  private api = inject(AdminApi);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly tenants = signal<Tenant[]>([]);
  readonly invoices = signal<Invoice[]>([]);
  readonly plans = signal<SubscriptionPlan[]>([]);

  readonly busyInvoiceId = signal<number | null>(null);

  // ─── Derived KPI / activity signals ───────────────────────────────────────

  readonly kpis = computed<KpiCard[]>(() => {
    const t = this.tenants();
    const i = this.invoices();
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const totalTenants = t.length;
    const activeSubs = t.filter((x) => x.has_active_subscription).length;
    const pendingVerifications = t.filter((x) => x.status === 'pending').length;
    const monthlyRevenue = i
      .filter((x) => x.status === 'paid' && x.paid_at && new Date(x.paid_at) >= monthStart)
      .reduce((sum, x) => sum + Number(x.amount), 0);

    return [
      {
        label: 'Total Tenants',
        value: totalTenants.toLocaleString(),
        hint: `${activeSubs} with active plan`,
        variant: 'emerald',
      },
      {
        label: 'Active Subscriptions',
        value: activeSubs.toLocaleString(),
        hint: `${totalTenants - activeSubs} without plan`,
        variant: 'plain',
      },
      {
        label: 'Pending Verifications',
        value: pendingVerifications.toLocaleString(),
        hint: pendingVerifications ? 'Action required' : 'All clear',
        variant: 'plain',
      },
      {
        label: 'Monthly Revenue',
        value: this.formatPeso(monthlyRevenue),
        hint: `${i.filter((x) => x.status === 'paid' && x.paid_at && new Date(x.paid_at) >= monthStart).length} invoices paid`,
        variant: 'plain',
      },
    ];
  });

  readonly pendingInvoices = computed(() =>
    this.invoices()
      .filter((x) => x.status === 'submitted' || x.status === 'pending')
      .slice(0, 6)
  );

  readonly recentTenants = computed(() =>
    [...this.tenants()]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 6)
  );

  readonly planDistribution = computed<PlanCount[]>(() => {
    const counts = new Map<number, number>();
    for (const t of this.tenants()) {
      if (t.subscription_plan) {
        counts.set(t.subscription_plan.id, (counts.get(t.subscription_plan.id) ?? 0) + 1);
      }
    }
    const total = Array.from(counts.values()).reduce((a, b) => a + b, 0) || 1;
    return this.plans()
      .map((plan) => {
        const count = counts.get(plan.id) ?? 0;
        return { plan, count, percent: Math.round((count / total) * 100) };
      })
      .sort((a, b) => b.count - a.count);
  });

  // ─── Lifecycle ────────────────────────────────────────────────────────────

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    forkJoin({
      tenants: this.api.listTenants({ per_page: 100 }),
      invoices: this.api.listInvoices({ per_page: 100 }),
      plans: this.api.listPlans(),
    }).subscribe({
      next: (res) => {
        this.tenants.set(res.tenants.data);
        this.invoices.set(res.invoices.data);
        this.plans.set(res.plans);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(this.readError(err));
        this.loading.set(false);
      },
    });
  }

  // ─── Invoice actions ──────────────────────────────────────────────────────

  verifyInvoice(inv: Invoice): void {
    const ref = window.prompt(
      `Enter the actual GCash reference for ${inv.invoice_number} (leave blank to skip comparison):`,
      inv.reference_number ?? ''
    );
    if (ref === null) return;
    this.busyInvoiceId.set(inv.id);
    this.api.verifyInvoice(inv.id, ref || undefined).subscribe({
      next: (updated) => {
        this.invoices.update((list) => list.map((x) => (x.id === updated.id ? updated : x)));
        this.busyInvoiceId.set(null);
      },
      error: (err) => {
        alert(this.readError(err));
        this.busyInvoiceId.set(null);
      },
    });
  }

  rejectInvoice(inv: Invoice): void {
    const reason = window.prompt(`Reason for rejecting ${inv.invoice_number}?`, '');
    if (reason === null) return;
    this.busyInvoiceId.set(inv.id);
    this.api.rejectInvoice(inv.id, reason || undefined).subscribe({
      next: (updated) => {
        this.invoices.update((list) => list.map((x) => (x.id === updated.id ? updated : x)));
        this.busyInvoiceId.set(null);
      },
      error: (err) => {
        alert(this.readError(err));
        this.busyInvoiceId.set(null);
      },
    });
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────

  formatPeso(amount: number): string {
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP',
      maximumFractionDigits: 0,
    }).format(amount);
  }

  formatDate(iso: string | null): string {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('en-PH', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  private readError(err: any): string {
    if (err?.error?.message) return err.error.message;
    if (err?.status === 401) return 'Unauthorized — paste your admin token.';
    if (err?.status === 403) return 'Forbidden — token is not an admin.';
    if (err?.status === 0) return 'Cannot reach API at localhost:8000. Is the backend running?';
    return err?.message ?? 'Request failed';
  }
}
