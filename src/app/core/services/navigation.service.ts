import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, Observable, map, catchError, throwError, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  MenuItem,
  MenuResponse,
  NavigationApiResponse,
  ApiResponse
} from '../../shared/interfaces';

@Injectable({
  providedIn: 'root'
})
export class NavigationService {
  private readonly API_URL = `${environment.apiUrl}/navigation`;

  // Menu state management
  private sidebarMenuSubject = new BehaviorSubject<MenuItem[]>([]);
  public sidebarMenu$ = this.sidebarMenuSubject.asObservable();

  private topNavMenuSubject = new BehaviorSubject<MenuItem[]>([]);
  public topNavMenu$ = this.topNavMenuSubject.asObservable();

  private quickAccessMenuSubject = new BehaviorSubject<MenuItem[]>([]);
  public quickAccessMenu$ = this.quickAccessMenuSubject.asObservable();

  private loadingSubject = new BehaviorSubject<boolean>(false);
  public loading$ = this.loadingSubject.asObservable();

  constructor(private http: HttpClient) { }

  /**
   * Load all menus for current user from backend
   * Una sola llamada HTTP que obtiene todos los menús
   */
  loadUserMenus(): Observable<MenuResponse> {
    console.log('📋 NavigationService.loadUserMenus() - Llamando al backend...');
    this.loadingSubject.next(true);

    // Obtener token del localStorage
    const token = localStorage.getItem('lab_auth_token');
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });

    // UNA SOLA llamada HTTP al backend
    return this.http.get<any>(`${this.API_URL}/menu`, { headers }).pipe(
      tap(response => {
        console.log('📋 Respuesta del backend:', response);

        // Transformar la respuesta del backend al formato esperado
        const menuData: MenuResponse = this.transformBackendResponse(response);

        // Actualizar los BehaviorSubjects
        this.sidebarMenuSubject.next(menuData.sidebarMenus || []);
        this.topNavMenuSubject.next(menuData.topNavMenus || []);
        this.quickAccessMenuSubject.next(menuData.quickAccessMenus || []);

        console.log('✅ Menús cargados desde backend:', {
          sidebar: menuData.sidebarMenus?.length || 0,
          topNav: menuData.topNavMenus?.length || 0,
          quickAccess: menuData.quickAccessMenus?.length || 0
        });

        this.loadingSubject.next(false);
      }),
      map(response => this.transformBackendResponse(response)),
      catchError(error => {
        console.error('❌ Error cargando menús del backend:', error);
        this.loadingSubject.next(false);

        // En caso de error, devolver estructura vacía
        const emptyMenuData: MenuResponse = {
          sidebarMenus: [],
          topNavMenus: [],
          quickAccessMenus: []
        };

        // Actualizar subjects con datos vacíos
        this.sidebarMenuSubject.next([]);
        this.topNavMenuSubject.next([]);
        this.quickAccessMenuSubject.next([]);

        return throwError(() => error);
      })
    );
  }

  /**
   * Transforma la respuesta del backend al formato esperado por el frontend
   */
  private transformBackendResponse(response: any): MenuResponse {
    // Extraer datos si vienen envueltos por el TransformInterceptor ({ success: true, data: [...] })
    const backendResponse = response?.data || response;

    if (!backendResponse || !Array.isArray(backendResponse)) {
      return {
        sidebarMenus: [],
        topNavMenus: [],
        quickAccessMenus: []
      };
    }

    // El backend ahora devuelve directamente un array de MenuItem simplificado
    // Todos los items van al sidebar por defecto ya que position fue eliminado
    const menuItems: MenuItem[] = backendResponse.map(item => ({
      id: item.id, // Ya es string (UUID)
      title: item.title || '',
      routerLink: this.normalizePath(item.routerLink),
      icon: item.icon || 'pi pi-circle',
      order: item.order || 0,
      isVisible: item.isVisible !== false,
      hasPermission: item.hasPermission !== false,
      requiredPermissions: item.requiredPermissions || [],
      counter: item.counter,
      createdAt: item.createdAt ? new Date(item.createdAt) : new Date(),
      updatedAt: item.updatedAt ? new Date(item.updatedAt) : new Date(),
      children: item.children ? this.transformChildrenRecursive(item.children) : []
    }));

    // Ordenar por el campo order
    menuItems.sort((a, b) => a.order - b.order);

    return {
      sidebarMenus: menuItems,
      topNavMenus: [], // Ya no se usa position
      quickAccessMenus: [] // Ya no se usa position
    };
  }

  /**
   * Transforma recursivamente los children del menú
   */
  private transformChildrenRecursive(children: any[]): MenuItem[] {
    if (!children || !Array.isArray(children)) {
      return [];
    }

    return children.map(child => ({
      id: child.id, // Ya es string (UUID)
      title: child.title || '',
      routerLink: this.normalizePath(child.routerLink),
      icon: child.icon || 'pi pi-circle',
      order: child.order || 0,
      isVisible: child.isVisible !== false,
      hasPermission: child.hasPermission !== false,
      requiredPermissions: child.requiredPermissions || [],
      counter: child.counter,
      createdAt: child.createdAt ? new Date(child.createdAt) : new Date(),
      updatedAt: child.updatedAt ? new Date(child.updatedAt) : new Date(),
      children: child.children ? this.transformChildrenRecursive(child.children) : []
    })).sort((a, b) => a.order - b.order);
  }

  /**
   * Get current sidebar menu items
   */
  getSidebarMenus(): MenuItem[] {
    return this.sidebarMenuSubject.value;
  }

  /**
   * Get current top navigation menu items
   */
  getTopNavMenus(): MenuItem[] {
    return this.topNavMenuSubject.value;
  }

  /**
   * Get current quick access menu items
   */
  getQuickAccessMenus(): MenuItem[] {
    return this.quickAccessMenuSubject.value;
  }

  /**
   * Clear all menu data
   */
  clearMenus(): void {
    this.sidebarMenuSubject.next([]);
    this.topNavMenuSubject.next([]);
    this.quickAccessMenuSubject.next([]);
  }
  /**
   * Normaliza la ruta para asegurar que tenga el prefijo /app
   */
  private normalizePath(path: string | undefined): string {
    if (!path || path === '#') return '#';

    // Si ya empieza con /app, devolver tal cual
    if (path.startsWith('/app')) return path;

    // Si empieza con /, agregar /app
    if (path.startsWith('/')) return `/app${path}`;

    // Si no empieza con /, agregar /app/
    return `/app/${path}`;
  }
}
