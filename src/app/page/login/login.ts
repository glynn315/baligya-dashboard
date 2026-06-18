import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { AuthService } from '../../Services/auth';

@Component({
  selector: 'app-login',
  imports: [CommonModule, FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  readonly email = signal('');
  readonly password = signal('');
  readonly showPassword = signal(false);
  readonly submitting = signal(false);
  readonly error = signal<string | null>(null);

  submit(): void {
    if (this.submitting()) return;
    const email = this.email().trim();
    const password = this.password();
    if (!email || !password) {
      this.error.set('Enter your email and password.');
      return;
    }

    this.submitting.set(true);
    this.error.set(null);
    this.auth.login(email, password).subscribe({
      next: () => {
        const redirect = this.route.snapshot.queryParamMap.get('redirect');
        this.router.navigateByUrl(redirect || '/dashboard');
      },
      error: (err) => {
        this.error.set(this.readError(err));
        this.submitting.set(false);
      },
    });
  }

  private readError(err: any): string {
    if (err?.error?.message) return err.error.message;
    if (err?.status === 401) return 'Invalid email or password.';
    if (err?.status === 403) return 'This dashboard is for administrators only.';
    if (err?.status === 0) return 'Cannot reach the API. Is the backend running?';
    return err?.message ?? 'Login failed. Please try again.';
  }
}
