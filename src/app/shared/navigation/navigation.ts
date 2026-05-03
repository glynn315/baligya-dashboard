import { Component } from '@angular/core';
import { LucideFileText, LucideLayoutTemplate, LucideStore, LucideLayoutDashboard, LucideBanknote } from '@lucide/angular';
import { RouterLink } from "@angular/router";

@Component({
  selector: 'app-navigation',
  imports: [LucideStore, LucideLayoutDashboard, LucideBanknote, RouterLink],
  templateUrl: './navigation.html',
  styleUrl: './navigation.css',
})
export class Navigation {}
