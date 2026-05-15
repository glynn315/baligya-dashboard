import { Component } from '@angular/core';
import {
  LucideStore,
  LucideLayoutDashboard,
  LucideBanknote,
  LucideSettings,
  LucideCircleHelp,
  LucideLogOut,
} from '@lucide/angular';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-navigation',
  imports: [
    LucideStore,
    LucideLayoutDashboard,
    LucideBanknote,
    LucideSettings,
    LucideCircleHelp,
    LucideLogOut,
    RouterLink,
    RouterLinkActive,
  ],
  templateUrl: './navigation.html',
  styleUrl: './navigation.css',
})
export class Navigation {}
