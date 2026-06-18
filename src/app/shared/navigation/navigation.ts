import { Component, inject } from '@angular/core';
import {
  LucideStore,
  LucideLayoutDashboard,
  LucideBanknote,
  LucideCreditCard,
  LucideLayers,
  LucideCircleHelp,
  LucideLogOut,
} from '@lucide/angular';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { AuthService } from '../../Services/auth';

@Component({
  selector: 'app-navigation',
  imports: [
    LucideStore,
    LucideLayoutDashboard,
    LucideBanknote,
    LucideCreditCard,
    LucideLayers,
    LucideCircleHelp,
    LucideLogOut,
    RouterLink,
    RouterLinkActive,
  ],
  templateUrl: './navigation.html',
  styleUrl: './navigation.css',
})
export class Navigation {
  private auth = inject(AuthService);

  logout(): void {
    this.auth.logout();
  }
}
