import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { AdminApi } from '../../Services/admin-api';
import { Invoice, InvoiceStatus } from '../../Services/admin-api.types';

@Component({
  selector: 'app-sales',
  imports: [CommonModule, FormsModule],
  templateUrl: './sales.html',
  styleUrl: './sales.css',
})
export class Sales implements OnInit {
  private api = inject(AdminApi);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly invoices = signal<Invoice[]>([]);
  readonly statusFilter = signal<InvoiceStatus | ''>('');
  readonly busyId = signal<number | null>(null);

  readonly filtered = computed(() => {
    const status = this.statusFilter();
    return status ? this.invoices().filter((x) => x.status === status) : this.invoices();
  });

  readonly totals = computed(() => {
    const list = this.filtered();
    return {
      count: list.length,
      paid: list.filter((x) => x.status === 'paid').reduce((s, x) => s + Number(x.amount), 0),
      pending: list
        .filter((x) => x.status === 'pending' || x.status === 'submitted')
        .reduce((s, x) => s + Number(x.amount), 0),
    };
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.listInvoices({ per_page: 100 }).subscribe({
      next: (res) => { this.invoices.set(res.data); this.loading.set(false); },
      error: (err) => { this.error.set(this.readError(err)); this.loading.set(false); },
    });
  }

  verify(inv: Invoice): void {
    const ref = window.prompt(
      `Actual GCash reference for ${inv.invoice_number} (leave blank to skip comparison):`,
      inv.reference_number ?? ''
    );
    if (ref === null) return;
    this.busyId.set(inv.id);
    this.api.verifyInvoice(inv.id, ref || undefined).subscribe({
      next: (updated) => this.applyUpdate(updated),
      error: (err) => { alert(this.readError(err)); this.busyId.set(null); },
    });
  }

  reject(inv: Invoice): void {
    const reason = window.prompt(`Reason for rejecting ${inv.invoice_number}?`, '');
    if (reason === null) return;
    this.busyId.set(inv.id);
    this.api.rejectInvoice(inv.id, reason || undefined).subscribe({
      next: (updated) => this.applyUpdate(updated),
      error: (err) => { alert(this.readError(err)); this.busyId.set(null); },
    });
  }

  private applyUpdate(updated: Invoice): void {
    this.invoices.update((list) => list.map((x) => (x.id === updated.id ? updated : x)));
    this.busyId.set(null);
  }

  formatPeso(amount: number): string {
    return new Intl.NumberFormat('en-PH', {
      style: 'currency', currency: 'PHP', maximumFractionDigits: 2,
    }).format(amount);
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
