import { Component, computed, inject } from '@angular/core';
import { Navigation } from '../../shared/navigation/navigation';
import { RouterOutlet } from '@angular/router';
import { LucideSearch, LucideMail, LucideBell } from '@lucide/angular';

import { AuthService } from '../../Services/auth';

@Component({
  selector: 'app-layout',
  imports: [Navigation, RouterOutlet, LucideSearch, LucideMail, LucideBell],
  templateUrl: './layout.html',
  styleUrl: './layout.css',
})
export class Layout {
  private auth = inject(AuthService);

  readonly user = this.auth.user;
  readonly initial = computed(() => (this.user()?.name ?? 'A').trim().charAt(0).toUpperCase());
}
