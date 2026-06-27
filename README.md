# Project Lab Frontend - Sistema de Gestión de Laboratorio Clínico

<div align="center">

![Angular](https://img.shields.io/badge/Angular-19.2-DD0031?style=for-the-badge&logo=angular&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![PrimeNG](https://img.shields.io/badge/PrimeNG-19.0-007ACC?style=for-the-badge&logo=prime&logoColor=white)

**Sistema empresarial de gestión para laboratorios clínicos**

[Documentación](#📚-documentación) •
[Instalación](#🚀-instalación) •
[Desarrollo](#💻-desarrollo) •
[Backend](../project-lab-backend)

</div>

---

## 📋 Descripción

Frontend desarrollado en Angular 19 para el Sistema de Gestión de Laboratorio Clínico. Proporciona una interfaz moderna, intuitiva y responsive para la gestión completa de operaciones de laboratorio.

## ✨ Características Principales

- ✅ **Angular 19** con Standalone Components
- ✅ **PrimeNG 19** - Componentes UI empresariales
- ✅ **TypeScript Strict Mode** - Type-safety completo
- ✅ **Responsive Design** - Adaptable a todos los dispositivos
- ✅ **Autenticación JWT** - Seguridad robusta
- ✅ **RBAC** - Control de acceso basado en roles
- ✅ **Lazy Loading** - Carga optimizada de módulos
- ✅ **Reactive Forms** - Formularios con validación
- ✅ **HTTP Interceptors** - Manejo automático de tokens
- ✅ **Charts & Reports** - Visualización de datos

## 🛠️ Stack Tecnológico

### Core
- **Angular**: 19.2.15
- **TypeScript**: 5.7+
- **RxJS**: 7.8+
- **Zone.js**: 0.15+

### UI & Styling
- **PrimeNG**: 19.0.0 - Componentes empresariales
- **PrimeIcons**: Librería de iconos
- **PrimeFlex**: Utilidades CSS (Grid, Flexbox)
- **SCSS**: Preprocesador CSS

### Utilidades
- **Chart.js**: Gráficos y estadísticas
- **jwt-decode**: Decodificación de tokens
- **date-fns**: Manipulación de fechas (pendiente)

### 🎨 Paleta de Colores Corporativa

Basada en el logo del Laboratorio MC:

| Color | Hex | Uso |
|-------|-----|-----|
| **Navy** | `#1a3a52` | Headers, navegación, elementos principales |
| **Blue** | `#4a90c8` | Botones, enlaces, elementos interactivos |
| **Blue Light** | `#6ba8d6` | Hover states, elementos activos |
| **Salmon** | `#e85d5d` | Acentos pequeños, notificaciones especiales |
| **Salmon Light** | `#f18686` | Hover sobre elementos salmón |
| **White** | `#ffffff` | Fondos principales (70% de la UI) |

**Distribución visual:** 70% Blanco + 20% Azul + 10% Salmón

📄 Ver documentación completa en [`COLOR_PALETTE.md`](./COLOR_PALETTE.md)

## 🚀 Instalación

### Prerrequisitos

- Node.js 20.19.1 o superior
- npm 11.3.0 o superior
- Angular CLI 19.2.10

### Pasos de Instalación

```bash
# 1. Clonar el repositorio (si aplica)
cd D:\project-lab\project-lab-frontend

# 2. Las dependencias ya están instaladas, pero si necesitas reinstalar:
npm install

# 3. Verificar que el backend esté corriendo
# El backend debe estar en: http://localhost:3000
```

## 💻 Desarrollo

### Servidor de Desarrollo

```bash
# Iniciar servidor de desarrollo
npm start

# O usando Angular CLI
ng serve

# Abrir automáticamente el navegador
ng serve --open

# Servidor en puerto diferente
ng serve --port 4300
```

La aplicación estará disponible en `http://localhost:4200/`

### Conectar con el Backend

1. Asegúrate de que el backend esté corriendo en `http://localhost:3000`
2. Verifica la conexión visitando `http://localhost:3000/api` (Swagger)
3. Las variables de entorno están en `src/environments/`

## 🏗️ Estructura del Proyecto

```
src/
├── app/
│   ├── core/                    # Servicios singleton
│   │   ├── guards/              # Auth & Role guards
│   │   ├── interceptors/        # HTTP interceptors
│   │   ├── services/            # API services
│   │   └── models/              # TypeScript interfaces
│   │
│   ├── shared/                  # Componentes compartidos
│   │   ├── components/          # UI components
│   │   ├── pipes/               # Custom pipes
│   │   └── directives/          # Custom directives
│   │
│   ├── features/                # Módulos de funcionalidades
│   │   ├── auth/                # Login, registro
│   │   ├── dashboard/           # Dashboard
│   │   ├── patients/            # Gestión pacientes
│   │   ├── orders/              # Ordenes
│   │   ├── exam-types/          # Tipos de exámenes
│   │   ├── results/             # Resultados
│   │   ├── billing/             # Facturación
│   │   └── ...                  # Otros módulos
│   │
│   ├── layout/                  # Layout components
│   ├── app.component.ts         # Root component
│   ├── app.config.ts            # App configuration
│   └── app.routes.ts            # Routes
│
├── environments/                # Configuración de entornos
├── assets/                      # Recursos estáticos
└── styles.scss                  # Estilos globales
```

## 📦 Scripts Disponibles

```bash
# Desarrollo
npm start                    # Dev server
ng serve                     # Dev server (alternativa)
ng serve --open             # Dev + abrir navegador

# Build
npm run build               # Build producción
ng build                    # Build desarrollo
ng build --configuration production  # Build optimizado

# Testing
npm test                    # Ejecutar tests
ng test                     # Tests con watch
ng test --code-coverage     # Tests con cobertura

# Linting
ng lint                     # ESLint

# Generación de código
ng g component features/patients/patient-list
ng g service core/services/auth
ng g guard core/guards/auth
ng g interceptor core/interceptors/jwt
```

## 🔐 Autenticación

El sistema usa JWT (JSON Web Tokens) para autenticación:

1. Login en `/auth/login`
2. Token almacenado en `localStorage`
3. Interceptor agrega token automáticamente
4. Guards protegen rutas por roles

### Roles Disponibles

- **ADMIN**: Acceso total al sistema
- **DOCTOR**: Gestión médica y resultados
- **TECHNICIAN**: Gestión de exámenes
- **RECEPTIONIST**: Gestión de pacientes y ordenes
- **CUSTOMER**: Vista limitada (paciente)

## 🎨 Personalización

### Temas de PrimeNG

Cambiar tema en `src/styles.scss`:

```scss
// Tema actual
@import 'primeng/resources/themes/lara-light-blue/theme.css';

// Otras opciones:
// @import 'primeng/resources/themes/lara-light-teal/theme.css';
// @import 'primeng/resources/themes/bootstrap4-light-blue/theme.css';
```

### Variables CSS

Personalizar colores en `src/styles.scss`:

```scss
:root {
  --primary-color: #2196F3;
  --success-color: #4CAF50;
  // ... más variables
}
```

## 📚 Documentación

- **[SETUP.md](./SETUP.md)** - Guía de configuración detallada
- **[Angular Docs](https://angular.dev)** - Documentación oficial de Angular
- **[PrimeNG Components](https://primeng.org)** - Componentes disponibles
- **[Backend API](http://localhost:3000/api)** - Swagger del backend

## 🔗 Endpoints del Backend

```
Base URL: http://localhost:3000

Auth:
- POST   /auth/login          # Iniciar sesión
- POST   /auth/register       # Registrar usuario

Patients:
- GET    /patients            # Listar pacientes
- POST   /patients            # Crear paciente
- GET    /patients/:id        # Ver paciente
- PATCH  /patients/:id        # Actualizar paciente
- DELETE /patients/:id        # Eliminar paciente

Orders:
- GET    /orders              # Listar ordenes
- POST   /orders              # Crear orden
- GET    /orders/:id          # Ver orden
- PATCH  /orders/:id          # Actualizar orden

... (Ver Swagger para endpoints completos)
```

## 🚧 Próximos Pasos

- [ ] Crear estructura de carpetas core/
- [ ] Implementar servicio de autenticación
- [ ] Crear interceptor JWT
- [ ] Implementar guards de autenticación
- [ ] Crear layout principal
- [ ] Implementar módulo de login
- [ ] Crear dashboard principal
- [ ] Implementar módulos de funcionalidades

## 📝 Notas de Desarrollo

- Usar **Standalone Components** (Angular 19)
- Implementar **Signals** para estado reactivo
- Preferir `inject()` sobre constructor injection
- Implementar **lazy loading** para módulos grandes
- Usar **Reactive Forms** para formularios complejos
- Implementar **error handling** global
- Agregar **loading states** en operaciones async

## 🤝 Contribución

Este es un proyecto empresarial interno. Para contribuir:

1. Crear feature branch
2. Hacer cambios
3. Crear Pull Request
4. Esperar code review

## 📄 Licencia

Copyright © 2025 Project Lab. Todos los derechos reservados.

---

<div align="center">

Desarrollado con ❤️ usando Angular 19 y PrimeNG

**[Backend](../project-lab-backend)** • **[Documentación](./SETUP.md)** • **[Swagger](http://localhost:3000/api)**

</div>
#   q u i c k l a b - f r o n t e n d  
 