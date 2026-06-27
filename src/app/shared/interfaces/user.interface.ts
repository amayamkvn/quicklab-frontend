export interface User {
  id: string; // UUID
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  roleId: string; // UUID
  digitalSignature?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  roleEntity?: Role; // Joined relation — name-based role display
}

export interface Role {
  id: string; // UUID
  name: string; // 'admin', 'doctor', 'recepcionista'
  description?: string;
  permissions: Permission[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export enum Permission {
  MANAGE_USERS = 'MANAGE_USERS',
  MANAGE_PATIENTS = 'MANAGE_PATIENTS',
  MANAGE_ORDERS = 'MANAGE_ORDERS',
  MANAGE_EXAM_TYPES = 'MANAGE_EXAM_TYPES',
  MANAGE_EXAM_CATEGORIES = 'MANAGE_EXAM_CATEGORIES',
  MANAGE_RESULTS = 'MANAGE_RESULTS',
  MANAGE_BILLING = 'MANAGE_BILLING',
  MANAGE_PROMOTIONS = 'MANAGE_PROMOTIONS',
  MANAGE_NAVIGATION = 'MANAGE_NAVIGATION',
  VIEW_REPORTS = 'VIEW_REPORTS',
  VIEW_DASHBOARD = 'VIEW_DASHBOARD',
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  user: User;
}

export interface DecodedToken {
  sub: string;
  email: string;
  roleId: string;
  permissions: Permission[];
  iat: number;
  exp: number;
}