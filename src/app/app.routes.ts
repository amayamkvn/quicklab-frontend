import { Routes } from '@angular/router';
import { AuthGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  // Root redirect - FIRST
  {
    path: '',
    redirectTo: '/app/home',
    pathMatch: 'full'
  },

  // Login route (standalone, no layout)
  {
    path: 'auth/login',
    loadComponent: () => import('./features/auth/login.component').then(m => m.LoginComponent)
  },

  // App routes with layout and AuthGuard
  {
    path: 'app',
    loadComponent: () => import('./layout/layout.component').then(m => m.LayoutComponent),
    canActivate: [AuthGuard],
    children: [
      {
        path: 'home',
        loadComponent: () => import('./features/home/home.component').then(m => m.HomeComponent)
      },
      {
        path: 'patients',
        loadComponent: () => import('./features/patients/patient-list/patient-list.component').then(m => m.PatientListComponent)
      },
      {
        path: 'patients/new',
        loadComponent: () => import('./features/patients/patient-form/patient-form.component').then(m => m.PatientFormComponent)
      },
      {
        path: 'patients/:id/edit',
        loadComponent: () => import('./features/patients/patient-form/patient-form.component').then(m => m.PatientFormComponent)
      },
      {
        path: 'patients/:id',
        loadComponent: () => import('./features/patients/patient-detail/patient-detail.component').then(m => m.PatientDetailComponent)
      },
      {
        path: 'catalogs',
        loadComponent: () => import('./features/exam-types/exam-type-list/exam-type-list.component').then(m => m.ExamTypeListComponent)
      },
      {
        path: 'exam-types/new',
        loadComponent: () => import('./features/exam-types/exam-type-form/exam-type-form.component').then(m => m.ExamTypeFormComponent)
      },
      {
        path: 'exam-types/:id/edit',
        loadComponent: () => import('./features/exam-types/exam-type-form/exam-type-form.component').then(m => m.ExamTypeFormComponent)
      },
      {
        path: 'orders',
        loadComponent: () => import('./features/orders/order-list/order-list.component').then(m => m.OrderListComponent)
      },
      {
        path: 'orders/new',
        loadComponent: () => import('./features/orders/order-form/order-form.component').then(m => m.OrderFormComponent)
      },
      {
        path: 'orders/:id',
        loadComponent: () => import('./features/orders/order-detail/order-detail.component').then(m => m.OrderDetailComponent)
      },
      {
        path: 'results',
        loadComponent: () => import('./features/results/result-list/result-list.component').then(m => m.ResultListComponent)
      },
      {
        path: 'results/:id/entry',
        loadComponent: () => import('./features/results/result-entry/result-entry.component').then(m => m.ResultEntryComponent)
      },
      {
        path: 'records',
        loadComponent: () => import('./features/records/record-list/record-list.component').then(m => m.RecordListComponent)
      },
      {
        path: 'records/:patientId',
        loadComponent: () => import('./features/records/record-detail/record-detail.component').then(m => m.RecordDetailComponent)
      },
      {
        path: 'users',
        loadComponent: () => import('./features/users/user-list/user-list.component').then(m => m.UserListComponent)
      },
      {
        path: 'cash-closing',
        loadComponent: () => import('./features/cash-closing/cash-closing.component').then(m => m.CashClosingComponent)
      },
      {
        path: '',
        redirectTo: 'home',
        pathMatch: 'full'
      }
    ]
  },

  // Wildcard - LAST
  {
    path: '**',
    redirectTo: '/auth/login',
    pathMatch: 'full'
  }
];
