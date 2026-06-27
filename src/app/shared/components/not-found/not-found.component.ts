import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [CommonModule, ButtonModule, CardModule],
  template: `
    <div class="error-container">
      <p-card class="error-card">
        <div class="error-content">
          <div class="error-icon">
            <i class="pi pi-exclamation-triangle" style="font-size: 4rem; color: #f59e0b;"></i>
          </div>
          <h1>404 - Page Not Found</h1>
          <p>The page you're looking for doesn't exist or has been moved.</p>
          <div class="error-actions">
            <p-button 
              label="Go Back" 
              icon="pi pi-arrow-left"
              (click)="goBack()">
            </p-button>
            <p-button 
              label="Go to Dashboard" 
              icon="pi pi-home"
              styleClass="p-button-outlined"
              (click)="goHome()">
            </p-button>
          </div>
        </div>
      </p-card>
    </div>
  `,
  styles: [`
    .error-container {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      padding: 1rem;
      background-color: #f9fafb;
    }
    .error-card {
      max-width: 500px;
      width: 100%;
    }
    .error-content {
      text-align: center;
      padding: 2rem;
    }
    .error-icon {
      margin-bottom: 2rem;
    }
    h1 {
      color: #1f2937;
      margin-bottom: 1rem;
    }
    p {
      color: #6b7280;
      margin-bottom: 2rem;
    }
    .error-actions {
      display: flex;
      gap: 1rem;
      justify-content: center;
      flex-wrap: wrap;
    }
  `]
})
export class NotFoundComponent {
  constructor(private router: Router) {}

  goBack(): void {
    window.history.back();
  }

  goHome(): void {
    this.router.navigate(['/home']);
  }
}