import { Routes } from '@angular/router';
import { Dashboard } from './page/dashboard/dashboard';
import { Sales } from './page/sales/sales';
import { Tenant } from './page/tenant/tenant';

export const routes: Routes = [
  { path: '', redirectTo: '/dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: Dashboard },
  { path: 'tenants', component: Tenant },
  { path: 'invoices', component: Sales },
];
