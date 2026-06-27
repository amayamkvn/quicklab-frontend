import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { AuthService } from '../../core/services/auth.service';
import { LoginRequest } from '../../shared/interfaces';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DialogModule,
    ButtonModule
  ],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements OnInit {
  email = '';
  password = '';
  showPassword = false;
  isLoading = false;
  errorMessage = '';
  returnUrl = '';
  
  displayForgotDialog = false;

  constructor(
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    // Get return URL from route parameters or default to home
    this.returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/app/home';
    
    // Si ya está autenticado, redirigir directamente
    if (this.authService.isAuthenticated()) {
      console.log('🔄 Usuario ya autenticado, redirigiendo a:', this.returnUrl);
      this.router.navigateByUrl(this.returnUrl);
    }
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  showForgotPasswordDialog(event: Event): void {
    event.preventDefault();
    this.displayForgotDialog = true;
  }

  onSubmit(): void {
    if (!this.email || !this.password) {
      this.errorMessage = 'Por favor completa todos los campos';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    const credentials: LoginRequest = {
      email: this.email,
      password: this.password
    };

    this.authService.login(credentials).subscribe({
      next: (response) => {
        console.log('🔍 Login response:', response);
        
        if (response.success && response.data) {
          console.log('✅ Login exitoso!');
          
          this.isLoading = false;
          
          // Navegación usando returnUrl o por defecto a /app/home
          const targetUrl = this.returnUrl || '/app/home';
          this.router.navigateByUrl(targetUrl)
            .then(success => {
              if (!success) {
                this.router.navigateByUrl('/app/home');
              }
            })
            .catch(error => {
              console.error('❌ Error navegación:', error);
              this.router.navigateByUrl('/app/home');
            });
        } else {
          this.isLoading = false;
          this.errorMessage = response.message || 'Error al iniciar sesión';
        }
      },
      error: (error) => {
        this.isLoading = false;
        console.error('❌ Login error:', error);
        this.errorMessage = error.error?.message || 'Error al iniciar sesión';
      }
    });
  }
}