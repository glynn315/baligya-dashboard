import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { AdminApi } from '../../Services/admin-api';
import {
  CreatePlanPayload,
  SubscriptionPlan,
  UpdatePlanPayload,
} from '../../Services/admin-api.types';

interface PlanForm {
  name: string;
  display_name: string;
  price: number;
  billing_cycle: 'monthly' | 'yearly';
  max_employees: number;
  max_products: number;
  features: string; // one feature per line
  is_active: boolean;
}

function emptyForm(): PlanForm {
  return {
    name: '',
    display_name: '',
    price: 0,
    billing_cycle: 'monthly',
    max_employees: 1,
    max_products: -1,
    features: '',
    is_active: true,
  };
}

@Component({
  selector: 'app-plans',
  imports: [CommonModule, FormsModule],
  templateUrl: './plans.html',
  styleUrl: './plans.css',
})
export class Plans implements OnInit {
  private api = inject(AdminApi);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly plans = signal<SubscriptionPlan[]>([]);

  /** null = closed, 'new' = creating, number = editing that plan id. */
  readonly editing = signal<number | 'new' | null>(null);
  readonly saving = signal(false);
  readonly formError = signal<string | null>(null);
  readonly form = signal<PlanForm>(emptyForm());
  readonly busyId = signal<number | null>(null);

  readonly isCreating = computed(() => this.editing() === 'new');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.listPlans().subscribe({
      next: (plans) => {
        this.plans.set(plans);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(this.readError(err));
        this.loading.set(false);
      },
    });
  }

  openCreate(): void {
    this.form.set(emptyForm());
    this.formError.set(null);
    this.editing.set('new');
  }

  openEdit(plan: SubscriptionPlan): void {
    this.form.set({
      name: plan.name,
      display_name: plan.display_name,
      price: plan.price,
      billing_cycle: plan.billing_cycle,
      max_employees: plan.max_employees,
      max_products: plan.max_products,
      features: this.featuresToText(plan.features),
      is_active: plan.is_active,
    });
    this.formError.set(null);
    this.editing.set(plan.id);
  }

  close(): void {
    if (this.saving()) return;
    this.editing.set(null);
  }

  patch<K extends keyof PlanForm>(key: K, value: PlanForm[K]): void {
    this.form.update((f) => ({ ...f, [key]: value }));
  }

  save(): void {
    const f = this.form();
    const features = f.features
      .split('\n')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    if (!f.display_name.trim()) {
      this.formError.set('Display name is required.');
      return;
    }

    this.saving.set(true);
    this.formError.set(null);

    const mode = this.editing();
    if (mode === 'new') {
      if (!/^[a-z][a-z0-9_]*$/.test(f.name)) {
        this.formError.set('Slug must be lowercase letters, digits, or underscores (start with a letter).');
        this.saving.set(false);
        return;
      }
      const payload: CreatePlanPayload = {
        name: f.name.trim(),
        display_name: f.display_name.trim(),
        price: Number(f.price),
        billing_cycle: f.billing_cycle,
        max_employees: Number(f.max_employees),
        max_products: Number(f.max_products),
        features,
      };
      this.api.createPlan(payload).subscribe({
        next: (plan) => {
          this.plans.update((list) => [...list, plan]);
          this.saving.set(false);
          this.editing.set(null);
        },
        error: (err) => {
          this.formError.set(this.readError(err));
          this.saving.set(false);
        },
      });
    } else if (typeof mode === 'number') {
      const payload: UpdatePlanPayload = {
        display_name: f.display_name.trim(),
        price: Number(f.price),
        billing_cycle: f.billing_cycle,
        max_employees: Number(f.max_employees),
        max_products: Number(f.max_products),
        features,
        is_active: f.is_active,
      };
      this.api.updatePlan(mode, payload).subscribe({
        next: (plan) => {
          this.plans.update((list) => list.map((p) => (p.id === plan.id ? plan : p)));
          this.saving.set(false);
          this.editing.set(null);
        },
        error: (err) => {
          this.formError.set(this.readError(err));
          this.saving.set(false);
        },
      });
    }
  }

  toggleActive(plan: SubscriptionPlan): void {
    this.busyId.set(plan.id);
    this.api.updatePlan(plan.id, { is_active: !plan.is_active }).subscribe({
      next: (updated) => {
        this.plans.update((list) => list.map((p) => (p.id === updated.id ? updated : p)));
        this.busyId.set(null);
      },
      error: (err) => {
        alert(this.readError(err));
        this.busyId.set(null);
      },
    });
  }

  formatPeso(amount: number): string {
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP',
      maximumFractionDigits: 2,
    }).format(amount);
  }

  productLimit(n: number): string {
    return n === -1 ? 'Unlimited' : String(n);
  }

  /** Render features (string list or {feature: enabled} map) as newline text for editing. */
  private featuresToText(features: SubscriptionPlan['features']): string {
    if (Array.isArray(features)) return features.join('\n');
    if (features && typeof features === 'object') {
      return Object.keys(features)
        .filter((k) => features[k])
        .join('\n');
    }
    return '';
  }

  private readError(err: any): string {
    if (err?.error?.errors) {
      const first = Object.values(err.error.errors)[0];
      if (Array.isArray(first) && first.length) return String(first[0]);
    }
    if (err?.error?.message) return err.error.message;
    if (err?.status === 401) return 'Session expired — please sign in again.';
    if (err?.status === 403) return 'Forbidden — admin access required.';
    if (err?.status === 0) return 'Cannot reach the API.';
    return err?.message ?? 'Request failed';
  }
}
