export const environment = {
  production: true,
  apiUrl: 'https://project-lab-backend-develop.up.railway.app', // Backend en Railway
  apiVersion: 'v1',
  appName: 'Project Lab',
  appVersion: '1.0.0',
  
  // Configuración de autenticación
  tokenKey: 'project-lab-token',
  tokenExpiryKey: 'project-lab-token-expiry',
  refreshTokenKey: 'project-lab-refresh-token',
  
  // Configuración de sesión
  sessionTimeout: 30 * 60 * 1000, // 30 minutos en milisegundos
  tokenRefreshInterval: 5 * 60 * 1000, // 5 minutos
  
  // Configuración de paginación
  defaultPageSize: 10,
  pageSizeOptions: [5, 10, 25, 50, 100],
  
  // Configuración de UI
  showDebugInfo: false,
  enableAnalytics: true,
  
  // URLs del backend
  endpoints: {
    auth: '/auth',
    users: '/users',
    roles: '/roles',
    patients: '/patients',
    orders: '/orders',
    examTypes: '/exam-types',
    exams: '/exams',
    results: '/results',
    billing: '/billing',
    medicalRecords: '/medical-records',
    promotions: '/promotions',
    health: '/health/database',
  },
};
