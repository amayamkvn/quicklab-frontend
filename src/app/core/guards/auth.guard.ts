import { Injectable } from '@angular/core';
import { CanActivate, Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { Observable } from 'rxjs';
import { AuthService } from '../services/auth.service';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {

  constructor(
    private authService: AuthService,
    private router: Router
  ) { }

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean> | Promise<boolean> | boolean {
    const token = this.authService.getToken();
    const isAuth = this.authService.isAuthenticated();

    console.log('🛡️ AuthGuard - Token existe:', !!token);
    console.log('🛡️ AuthGuard - isAuthenticated:', isAuth);
    console.log('🛡️ AuthGuard - URL solicitada:', state.url);

    if (isAuth && token) {
      console.log('✅ AuthGuard - Acceso permitido');
      return true;
    } else {
      console.log('❌ AuthGuard - Redirigiendo a login');
      this.router.navigate(['/auth/login'], {
        queryParams: { returnUrl: state.url }
      });
      return false;
    }
  }
}