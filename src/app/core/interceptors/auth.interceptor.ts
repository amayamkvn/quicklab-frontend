import { Injectable } from '@angular/core';
import { 
  HttpInterceptor, 
  HttpRequest, 
  HttpHandler, 
  HttpEvent,
  HttpErrorResponse 
} from '@angular/common/http';
import { Observable, throwError, catchError, switchMap, take } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { Router } from '@angular/router';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    // Get the auth token
    const token = this.authService.getToken();

    // Clone the request and add authorization header if token exists
    let authReq = req;
    if (token) {
      authReq = req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`
        }
      });
    }

    // Handle the request and catch errors
    return next.handle(authReq).pipe(
      catchError((error: HttpErrorResponse) => {
        if (error.status === 401) {
          // Token expired or invalid, try to refresh
          if (token && this.shouldAttemptRefresh(req.url)) {
            return this.handleTokenRefresh(req, next);
          } else {
            // Logout user and redirect to login
            this.authService.logout();
            this.router.navigate(['/auth/login']);
          }
        }
        
        return throwError(() => error);
      })
    );
  }

  /**
   * Check if we should attempt token refresh for this request
   */
  private shouldAttemptRefresh(url: string): boolean {
    // Don't attempt refresh for login or refresh endpoints
    return !url.includes('/auth/login') && !url.includes('/auth/refresh');
  }

  /**
   * Attempt to refresh token and retry original request
   */
  private handleTokenRefresh(originalReq: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    return this.authService.refreshToken().pipe(
      take(1),
      switchMap((response) => {
        if (response.success && response.data) {
          // Token refreshed successfully, retry original request with new token
          const newToken = response.data.access_token;
          const authReq = originalReq.clone({
            setHeaders: {
              Authorization: `Bearer ${newToken}`
            }
          });
          return next.handle(authReq);
        } else {
          // Refresh failed, logout user
          this.authService.logout();
          this.router.navigate(['/auth/login']);
          return throwError(() => new Error('Token refresh failed'));
        }
      }),
      catchError((error) => {
        // Refresh failed, logout user
        this.authService.logout();
        this.router.navigate(['/auth/login']);
        return throwError(() => error);
      })
    );
  }
}