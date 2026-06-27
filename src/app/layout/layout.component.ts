import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { Subject, takeUntil, combineLatest } from 'rxjs';

// Services
import { AuthService } from '../core/services/auth.service';
import { NavigationService } from '../core/services/navigation.service';

// Interfaces
import { User, MenuItem } from '../shared/interfaces';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive
  ],
  templateUrl: './layout.component.html',
  styleUrls: ['./layout.component.scss']
})
export class LayoutComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  // User data
  currentUser: User | null = null;
  userMenuItems: any[] = [];

  // Navigation data
  sidebarMenus: MenuItem[] = [];
  topNavMenus: MenuItem[] = [];
  quickAccessMenus: MenuItem[] = [];

  // UI State
  sidebarVisible = false;
  sidebarCollapsed = false;
  navigationLoading = false;

  // Flag para evitar loops infinitos
  private menuLoadAttempted = false;

  constructor(
    private authService: AuthService,
    private navigationService: NavigationService,
    public router: Router
  ) { }

  ngOnInit(): void {
    console.log('🏗️ LayoutComponent initialized');

    this.initializeLayout();
    this.setupUserMenu();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initializeLayout(): void {
    // Subscribe to user and navigation data
    combineLatest([
      this.authService.currentUser$,
      this.navigationService.sidebarMenu$,
      this.navigationService.topNavMenu$,
      this.navigationService.quickAccessMenu$,
      this.navigationService.loading$
    ]).pipe(
      takeUntil(this.destroy$)
    ).subscribe(([user, sidebarMenus, topNavMenus, quickAccessMenus, loading]) => {
      this.currentUser = user;
      this.sidebarMenus = sidebarMenus;
      this.topNavMenus = topNavMenus;
      this.quickAccessMenus = quickAccessMenus;
      this.navigationLoading = loading;

      // Load menus when user is available but menus are empty
      // Solo intentar una vez para evitar loops
      if (user && sidebarMenus.length === 0 && !loading && !this.menuLoadAttempted) {
        console.log('📋 User detected, attempting to load menus...');
        this.menuLoadAttempted = true;
        this.loadUserMenus();
      }
    });
  }

  private setupUserMenu(): void {
    this.userMenuItems = [
      {
        label: 'Profile',
        icon: 'pi pi-user',
        command: () => this.navigateToProfile()
      },
      {
        label: 'Settings',
        icon: 'pi pi-cog',
        command: () => this.navigateToSettings()
      },
      { separator: true },
      {
        label: 'Logout',
        icon: 'pi pi-sign-out',
        command: () => this.logout()
      }
    ];
  }

  private loadUserMenus(): void {
    console.log('🔄 Loading user menus...');
    this.navigationService.loadUserMenus().subscribe({
      next: (menuData) => {
        console.log('✅ Menus loaded successfully:', menuData);
        // The menu data is already updated in the service subjects
        // No need to manually assign here
      },
      error: (error) => {
        console.error('❌ Failed to load menus:', error);
        // Set empty menus on error
        this.sidebarMenus = [];
        this.topNavMenus = [];
        this.quickAccessMenus = [];
      }
    });
  }

  // Navigation methods
  onMenuItemClick(menuItem: MenuItem): void {
    if (menuItem.routerLink && menuItem.routerLink !== '#') {
      this.router.navigate([menuItem.routerLink]);

      // Close sidebar on mobile after navigation
      if (window.innerWidth <= 768) {
        this.sidebarVisible = false;
      }
    }
  }

  // Sidebar methods
  toggleSidebar(): void {
    this.sidebarVisible = !this.sidebarVisible;
  }

  toggleSidebarCollapse(): void {
    this.sidebarCollapsed = !this.sidebarCollapsed;
  }

  // User menu methods
  navigateToProfile(): void {
    this.router.navigate(['/profile']);
  }

  navigateToSettings(): void {
    this.router.navigate(['/settings']);
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/auth/login']);
  }

  // Utility methods
  getUserInitials(): string {
    if (!this.currentUser) return 'U';

    const firstName = this.currentUser.firstName?.[0] || '';
    const lastName = this.currentUser.lastName?.[0] || '';

    return (firstName + lastName).toUpperCase() || 'U';
  }

  getUserDisplayName(): string {
    if (!this.currentUser) return 'User';

    return `${this.currentUser.firstName || ''} ${this.currentUser.lastName || ''}`.trim() || this.currentUser.email;
  }

  getUserRole(): string {
    if (!this.currentUser) return 'Usuario';

    // Role info comes from roleEntity (joined relation)
    const roleEntity = this.currentUser.roleEntity;

    if (roleEntity) {
      const roleMap: Record<string, string> = {
        'admin': 'Administrador',
        'doctor': 'Doctor / Técnico',
        'recepcionista': 'Recepcionista',
      };
      return roleMap[roleEntity.name] || roleEntity.name;
    }

    return 'Usuario';
  }

  // Menu tree rendering helpers
  hasChildren(menuItem: MenuItem): boolean {
    return menuItem.children !== undefined && menuItem.children.length > 0;
  }

  isMenuItemVisible(menuItem: MenuItem): boolean {
    // Check if user has required permissions for this menu item
    if (menuItem.requiredPermissions && menuItem.requiredPermissions.length > 0) {
      return this.authService.hasAnyPermission(menuItem.requiredPermissions);
    }

    // Usar isVisible y hasPermission del backend
    return menuItem.isVisible && menuItem.hasPermission;
  }

  getMenuItemIcon(menuItem: MenuItem): string {
    return menuItem.icon || 'pi pi-circle';
  }

  // Responsive methods
  onResize(event: any): void {
    if (event.target.innerWidth > 768) {
      this.sidebarVisible = false;
    }
  }

  // Menu item styling helpers
  getMenuItemClass(menuItem: MenuItem): string {
    const classes = ['menu-item'];

    // Add active class if current route matches
    if (menuItem.routerLink && this.router.url === menuItem.routerLink) {
      classes.push('active');
    }

    return classes.join(' ');
  }
}