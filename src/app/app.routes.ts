import { Routes } from '@angular/router';

import { Layout } from './layout/layout/layout';
import { Login } from './page/login/login';
import { Dashboard } from './page/dashboard/dashboard';
import { Sales } from './page/sales/sales';
import { Tenant } from './page/tenant/tenant';
import { Plans } from './page/plans/plans';
import { Modules } from './page/modules/modules';
import { authGuard, guestGuard } from './Services/auth.guard';

export const routes: Routes = [
  { path: 'login', component: Login, canActivate: [guestGuard] },
  {
    path: '',
    component: Layout,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: Dashboard },
      { path: 'tenants', component: Tenant },
      { path: 'plans', component: Plans },
      { path: 'modules', component: Modules },
      { path: 'invoices', component: Sales },
    ],
  },
  { path: '**', redirectTo: '' },
];
