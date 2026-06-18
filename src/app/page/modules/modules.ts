import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { AdminApi } from '../../Services/admin-api';
import {
  CreateModulePayload,
  Module,
  UpdateModulePayload,
} from '../../Services/admin-api.types';

interface ModuleForm {
  name: string;
  display_name: string;
  description: string;
  icon: string;
  sort_order: number;
  is_active: boolean;
}

function emptyForm(): ModuleForm {
  return {
    name: '',
    display_name: '',
    description: '',
    icon: '',
    sort_order: 0,
    is_active: true,
  };
}

@Component({
  selector: 'app-modules',
  imports: [CommonModule, FormsModule],
  templateUrl: './modules.html',
  styleUrl: './modules.css',
})
export class Modules implements OnInit {
  private api = inject(AdminApi);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly modules = signal<Module[]>([]);

  readonly editing = signal<number | 'new' | null>(null);
  readonly saving = signal(false);
  readonly formError = signal<string | null>(null);
  readonly form = signal<ModuleForm>(emptyForm());
  readonly busyId = signal<number | null>(null);

  readonly isCreating = computed(() => this.editing() === 'new');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.listModules().subscribe({
      next: (modules) => {
        this.modules.set(modules);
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

  openEdit(m: Module): void {
    this.form.set({
      name: m.name,
      display_name: m.display_name,
      description: m.description ?? '',
      icon: m.icon ?? '',
      sort_order: m.sort_order,
      is_active: m.is_active,
    });
    this.formError.set(null);
    this.editing.set(m.module_id);
  }

  close(): void {
    if (this.saving()) return;
    this.editing.set(null);
  }

  patch<K extends keyof ModuleForm>(key: K, value: ModuleForm[K]): void {
    this.form.update((f) => ({ ...f, [key]: value }));
  }

  save(): void {
    const f = this.form();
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
      const payload: CreateModulePayload = {
        name: f.name.trim(),
        display_name: f.display_name.trim(),
        description: f.description.trim() || null,
        icon: f.icon.trim() || null,
        sort_order: Number(f.sort_order),
        is_active: f.is_active,
      };
      this.api.createModule(payload).subscribe({
        next: (m) => {
          this.modules.update((list) => [...list, m]);
          this.saving.set(false);
          this.editing.set(null);
        },
        error: (err) => {
          this.formError.set(this.readError(err));
          this.saving.set(false);
        },
      });
    } else if (typeof mode === 'number') {
      const payload: UpdateModulePayload = {
        display_name: f.display_name.trim(),
        description: f.description.trim() || null,
        icon: f.icon.trim() || null,
        sort_order: Number(f.sort_order),
        is_active: f.is_active,
      };
      this.api.updateModule(mode, payload).subscribe({
        next: (m) => {
          this.modules.update((list) => list.map((x) => (x.module_id === m.module_id ? m : x)));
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

  toggleActive(m: Module): void {
    this.busyId.set(m.module_id);
    this.api.updateModule(m.module_id, { is_active: !m.is_active }).subscribe({
      next: (updated) => {
        this.modules.update((list) => list.map((x) => (x.module_id === updated.module_id ? updated : x)));
        this.busyId.set(null);
      },
      error: (err) => {
        alert(this.readError(err));
        this.busyId.set(null);
      },
    });
  }

  remove(m: Module): void {
    const detach = confirm(
      `Delete module "${m.display_name}"?\n\nClick OK to also remove it from every tenant that has it enabled, or Cancel to abort.`,
    );
    if (!detach) return;
    this.busyId.set(m.module_id);
    this.api.deleteModule(m.module_id, true).subscribe({
      next: () => {
        this.modules.update((list) => list.filter((x) => x.module_id !== m.module_id));
        this.busyId.set(null);
      },
      error: (err) => {
        alert(this.readError(err));
        this.busyId.set(null);
      },
    });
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
