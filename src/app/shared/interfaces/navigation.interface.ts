// Interfaces simplificadas para coincidir con el backend
export interface MenuItem {
  id: string; // UUID
  title: string;
  routerLink?: string; // Cambió de "url"
  icon?: string;
  order: number;
  isVisible: boolean;
  hasPermission: boolean;
  requiredPermissions: string[];
  children?: MenuItem[];
  counter?: number; // Contador dinámico (notificaciones, etc.)
  createdAt: Date;
  updatedAt: Date;
}

export interface RoleMenu {
  id: string; // UUID
  roleId: string; // UUID
  menuItemId: string; // UUID
  isVisible: boolean;
  customOrder?: number;
  menuItem?: MenuItem;
  createdAt: Date;
  updatedAt: Date;
}

export interface MenuResponse {
  sidebarMenus: MenuItem[];
  topNavMenus: MenuItem[];
  quickAccessMenus: MenuItem[];
}

// Para compatibilidad con navegación actual del frontend
export interface NavigationApiResponse {
  success: boolean;
  data: MenuItem[];
  message?: string;
}