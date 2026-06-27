import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subject, takeUntil } from 'rxjs';
import { Router } from '@angular/router';
import { DialogService, DynamicDialogRef } from 'primeng/dynamicdialog';
import { PatientModalFormComponent } from '../../shared/components/patient-modal-form/patient-modal-form.component';
import { OrderModalFormComponent } from '../../shared/components/order-modal-form/order-modal-form.component';

// Services
import { AuthService } from '../../core/services/auth.service';
import { NavigationService } from '../../core/services/navigation.service';
import { OrdersService } from '../../core/services/orders.service';

// Interfaces
import { User, Permission } from '../../shared/interfaces';

interface DashboardCard {
  title: string;
  value: string | number;
  icon: string;
  color: string;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  permission?: Permission;
  route?: string;
}

interface RecentActivity {
  id: string;
  title: string;
  description: string;
  timestamp: Date;
  type: 'exam' | 'patient' | 'result' | 'billing';
  status: 'pending' | 'completed' | 'cancelled';
}

import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
    PageHeaderComponent
  ],
  providers: [DialogService],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class HomeComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  currentUser: User | null = null;
  dashboardCards: DashboardCard[] = [];
  recentActivities: RecentActivity[] = [];
  chartData: any;
  chartOptions: any;

  private stats = {
    totalOrders: 0,
    ordersToday: 0,
    pendingOrders: 0,
    totalPatients: 0,
    newPatientsToday: 0,
    pendingResults: 0,
    totalUsers: 0,
    totalExamTypes: 0,
    totalCategories: 0
  };

  private dialogRef: DynamicDialogRef | undefined;

  constructor(
    public authService: AuthService,
    private router: Router,
    private navigationService: NavigationService,
    private ordersService: OrdersService,
    private dialogService: DialogService
  ) { }

  ngOnInit(): void {
    this.initializeComponent();
    this.setupChartData();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initializeComponent(): void {
    this.authService.currentUser$
      .pipe(takeUntil(this.destroy$))
      .subscribe(user => {
        this.currentUser = user;
        if (user) {
          this.loadDashboardData();
          this.loadRecentActivities();
        }
      });
  }

  private loadDashboardData(): void {
    // Load real stats from backend, then build cards from menu
    this.ordersService.getStats().pipe(takeUntil(this.destroy$)).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.stats = res.data;
        }
        this.navigationService.sidebarMenu$
          .pipe(takeUntil(this.destroy$))
          .subscribe(menuItems => {
            if (menuItems && menuItems.length > 0) {
              this.setupDashboardCardsFromMenu(menuItems);
            }
          });
      },
      error: () => {
        // Fallback: build cards without real stats
        this.navigationService.sidebarMenu$
          .pipe(takeUntil(this.destroy$))
          .subscribe(menuItems => {
            if (menuItems && menuItems.length > 0) {
              this.setupDashboardCardsFromMenu(menuItems);
            }
          });
      }
    });
  }

  private setupDashboardCardsFromMenu(menuItems: any[]): void {
    // Filter out the "Inicio" and "Dashboard" menu item and create dashboard cards
    const dashboardMenus = menuItems.filter(item => item.title !== 'Inicio' && item.title !== 'Dashboard');

    this.dashboardCards = dashboardMenus.map(menuItem => {
      // Map menu items to dashboard cards with mock data
      const cardData = this.getCardDataForMenu(menuItem);
      return {
        title: menuItem.title,
        value: cardData.value,
        icon: menuItem.icon,
        color: cardData.color,
        trend: cardData.trend,
        permission: cardData.permission,
        route: menuItem.routerLink
      };
    });
  }

  private getCardDataForMenu(menuItem: any): any {
    const cardDataMap: { [key: string]: any } = {
      'Ordenes': {
        value: this.stats.ordersToday > 0 ? this.stats.ordersToday : this.stats.totalOrders,
        color: 'blue',
        trend: { value: this.stats.ordersToday, isPositive: true },
        permission: Permission.MANAGE_ORDERS
      },
      'Resultados': {
        value: this.stats.pendingResults,
        color: 'orange',
        trend: { value: this.stats.pendingResults, isPositive: false },
        permission: Permission.MANAGE_RESULTS
      },
      'Pacientes': {
        value: this.stats.newPatientsToday > 0 ? this.stats.newPatientsToday : this.stats.totalPatients,
        color: 'green',
        trend: { value: this.stats.newPatientsToday, isPositive: true },
        permission: Permission.MANAGE_PATIENTS
      },
      'Doctores': {
        value: '—',
        color: 'purple',
        trend: null,
        permission: Permission.MANAGE_USERS
      },
      'Inventario': { value: '—', color: 'red', trend: null, permission: Permission.MANAGE_EXAM_TYPES },
      'Facturación': { value: '—', color: 'indigo', trend: null, permission: Permission.MANAGE_BILLING },
      'Catálogos': { value: `${this.stats.totalCategories || 0} <span class="metric-subtitle">categorías</span> ${this.stats.totalExamTypes || 0} <span class="metric-subtitle">exámenes</span>`, color: 'teal', trend: null, permission: Permission.MANAGE_EXAM_TYPES },
      'Usuarios': { value: this.stats.totalUsers !== undefined ? this.stats.totalUsers : '—', color: 'gray', trend: null, permission: Permission.MANAGE_USERS },
      'Expediente': { value: this.stats.totalPatients !== undefined ? this.stats.totalPatients : '—', color: 'teal', trend: null, permission: Permission.MANAGE_RESULTS },
      'Cierre de Caja': { value: '—', color: 'indigo', trend: null, permission: Permission.VIEW_REPORTS },
    };

    return cardDataMap[menuItem.title] || {
      value: '—',
      color: 'gray',
      trend: null,
      permission: Permission.VIEW_DASHBOARD
    };
  }

  private setupDashboardCards(): void {
    if (!this.currentUser) return;

    const userRoleName = this.currentUser.roleEntity?.name || '';
    const roleDisplayMap: Record<string, string> = {
      'admin': 'Admin',
      'doctor': 'Doctor',
      'recepcionista': 'Receptionist'
    };
    const userRole = roleDisplayMap[userRoleName] || 'Admin';

    // Base cards available to all roles
    const baseCards: DashboardCard[] = [
      {
        title: 'Total Patients',
        value: 1247,
        icon: 'pi pi-users',
        color: 'blue',
        trend: { value: 12, isPositive: true },
        permission: Permission.VIEW_DASHBOARD,
        route: '/app/patients'
      }
    ];

    // Role-specific cards
    switch (userRole) {
      case 'Admin':
        this.dashboardCards = [
          ...baseCards,
          {
            title: 'Active Users',
            value: 23,
            icon: 'pi pi-user',
            color: 'green',
            trend: { value: 5, isPositive: true },
            permission: Permission.MANAGE_USERS,
            route: '/app/users'
          },
          {
            title: 'Pending Exams',
            value: 89,
            icon: 'pi pi-clock',
            color: 'orange',
            trend: { value: 3, isPositive: false },
            permission: Permission.MANAGE_EXAM_TYPES,
            route: '/app/exam-types'
          },
          {
            title: 'Monthly Revenue',
            value: 'L 45,230',
            icon: 'pi pi-dollar',
            color: 'purple',
            trend: { value: 8, isPositive: true },
            permission: Permission.VIEW_REPORTS,
            route: '/app/billing'
          },
          {
            title: 'Exam Types',
            value: 156,
            icon: 'pi pi-list',
            color: 'teal',
            permission: Permission.MANAGE_EXAM_TYPES,
            route: '/app/exam-types'
          },
          {
            title: 'System Notifications',
            value: 12,
            icon: 'pi pi-bell',
            color: 'red',
            permission: Permission.VIEW_REPORTS,
            route: '/app/notifications'
          }
        ];
        break;

      case 'Receptionist':
        this.dashboardCards = [
          ...baseCards,
          {
            title: 'Today\'s Appointments',
            value: 24,
            icon: 'pi pi-calendar',
            color: 'green',
            trend: { value: 2, isPositive: true },
            permission: Permission.MANAGE_EXAM_TYPES,
            route: '/app/exam-types'
          },
          {
            title: 'Pending Orders',
            value: 15,
            icon: 'pi pi-shopping-cart',
            color: 'orange',
            permission: Permission.MANAGE_ORDERS,
            route: '/app/orders'
          },
          {
            title: 'Billing Queue',
            value: 8,
            icon: 'pi pi-money-bill',
            color: 'blue',
            permission: Permission.MANAGE_BILLING,
            route: '/app/billing'
          },
          {
            title: 'New Patients',
            value: 5,
            icon: 'pi pi-user-plus',
            color: 'purple',
            trend: { value: 1, isPositive: true },
            permission: Permission.MANAGE_PATIENTS,
            route: '/app/patients/new'
          }
        ];
        break;

      case 'Doctor':
        this.dashboardCards = [
          ...baseCards,
          {
            title: 'Pending Results',
            value: 32,
            icon: 'pi pi-file-edit',
            color: 'orange',
            permission: Permission.MANAGE_RESULTS,
            route: '/app/results'
          },
          {
            title: 'Today\'s Reviews',
            value: 18,
            icon: 'pi pi-eye',
            color: 'green',
            permission: Permission.MANAGE_RESULTS,
            route: '/app/medical-records'
          },
          {
            title: 'Critical Results',
            value: 3,
            icon: 'pi pi-exclamation-triangle',
            color: 'red',
            permission: Permission.MANAGE_RESULTS,
            route: '/app/results/critical'
          },
          {
            title: 'Reports Generated',
            value: 156,
            icon: 'pi pi-file-pdf',
            color: 'blue',
            trend: { value: 15, isPositive: true },
            permission: Permission.VIEW_REPORTS,
            route: '/app/reports'
          }
        ];
        break;

      default:
        this.dashboardCards = baseCards;
    }

    // Filter cards based on user permissions
    this.dashboardCards = this.dashboardCards.filter(card => {
      if (card.permission) {
        return this.authService.hasPermission(card.permission);
      }
      return true;
    });
  }

  private loadRecentActivities(): void {
    // Mock data - in real app, this would come from an API
    this.recentActivities = [
      {
        id: '1',
        title: 'Blood Test Completed',
        description: 'Patient John Doe - CBC analysis finished',
        timestamp: new Date(Date.now() - 30 * 60 * 1000), // 30 minutes ago
        type: 'exam',
        status: 'completed'
      },
      {
        id: '2',
        title: 'New Patient Registered',
        description: 'Sarah Johnson added to the system',
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
        type: 'patient',
        status: 'completed'
      },
      {
        id: '3',
        title: 'Billing Processing',
        description: 'Invoice #12345 pending payment',
        timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000), // 4 hours ago
        type: 'billing',
        status: 'pending'
      },
      {
        id: '4',
        title: 'X-Ray Results',
        description: 'Chest X-Ray results available for review',
        timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000), // 6 hours ago
        type: 'result',
        status: 'completed'
      },
      {
        id: '5',
        title: 'Appointment Cancelled',
        description: 'Patient Michael Smith cancelled morning appointment',
        timestamp: new Date(Date.now() - 8 * 60 * 60 * 1000), // 8 hours ago
        type: 'exam',
        status: 'cancelled'
      }
    ];
  }

  private setupChartData(): void {
    // Mock chart data - in real app, this would come from an API
    this.chartData = {
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
      datasets: [
        {
          label: 'Exams Completed',
          data: [65, 59, 80, 81, 56, 85],
          borderColor: '#667eea',
          backgroundColor: 'rgba(102, 126, 234, 0.1)',
          tension: 0.4
        },
        {
          label: 'New Patients',
          data: [28, 48, 40, 19, 86, 67],
          borderColor: '#f093fb',
          backgroundColor: 'rgba(240, 147, 251, 0.1)',
          tension: 0.4
        }
      ]
    };

    this.chartOptions = {
      responsive: true,
      plugins: {
        legend: {
          position: 'bottom'
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          grid: {
            color: '#e5e7eb'
          }
        },
        x: {
          grid: {
            color: '#e5e7eb'
          }
        }
      }
    };
  }

  // Helper methods
  getWelcomeMessage(): string {
    const hour = new Date().getHours();
    let greeting = 'Good day';

    if (hour < 12) {
      greeting = 'Good morning';
    } else if (hour < 18) {
      greeting = 'Good afternoon';
    } else {
      greeting = 'Good evening';
    }

    const firstName = this.currentUser?.firstName || 'User';
    return `${greeting}, ${firstName}!`;
  }

  getUserRole(): string {
    if (!this.currentUser?.roleEntity) return 'Usuario';

    const roleMap: Record<string, string> = {
      'admin': 'Administrador',
      'doctor': 'Doctor / Técnico',
      'recepcionista': 'Recepcionista',
    };

    return roleMap[this.currentUser.roleEntity.name] || this.currentUser.roleEntity.name;
  }

  getTrendIcon(isPositive: boolean): string {
    return isPositive ? 'pi pi-arrow-up' : 'pi pi-arrow-down';
  }

  getTrendClass(isPositive: boolean): string {
    return isPositive ? 'trend-positive' : 'trend-negative';
  }

  getActivityIcon(type: string): string {
    const iconMap: { [key: string]: string } = {
      exam: 'pi pi-calendar',
      patient: 'pi pi-user',
      result: 'pi pi-file',
      billing: 'pi pi-money-bill'
    };
    return iconMap[type] || 'pi pi-circle';
  }

  getStatusSeverity(status: string): "success" | "info" | "warn" | "danger" | "secondary" | "contrast" {
    const severityMap: { [key: string]: "success" | "info" | "warn" | "danger" | "secondary" | "contrast" } = {
      completed: 'success',
      pending: 'warn',
      cancelled: 'danger'
    };
    return severityMap[status] || 'info';
  }

  formatTimestamp(timestamp: Date): string {
    const now = new Date();
    const diff = now.getTime() - timestamp.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 60) {
      return `${minutes} minutes ago`;
    } else if (hours < 24) {
      return `${hours} hours ago`;
    } else {
      return `${days} days ago`;
    }
  }

  // Navigation methods for dashboard cards
  navigateToOrders(): void {
    console.log('Navegando a Ordenes');
    // this.router.navigate(['/app/orders']);
  }

  navigateToResults(): void {
    console.log('Navegando a Resultados');
    // this.router.navigate(['/app/results']);
  }

  navigateToPatients(): void {
    console.log('Navegando a Pacientes');
    // this.router.navigate(['/app/patients']);
  }

  navigateToDoctors(): void {
    console.log('Navegando a Doctores');
    // this.router.navigate(['/app/doctors']);
  }

  navigateToInventory(): void {
    console.log('Navegando a Inventario');
    // this.router.navigate(['/app/inventory']);
  }

  navigateToAppointments(): void {
    console.log('Navegando a Citas');
    // this.router.navigate(['/app/appointments']);
  }

  navigateToBilling(): void {
    console.log('Navegando a Facturación');
    // this.router.navigate(['/app/billing']);
  }

  navigateToAnalytics(): void {
    console.log('Navegando a Analytics');
    // this.router.navigate(['/app/analytics']);
  }

  navigateToQuality(): void {
    console.log('Navegando a Calidad');
    // this.router.navigate(['/app/quality']);
  }

  // Header action methods
  onNewOrder(): void {
    this.dialogRef = this.dialogService.open(OrderModalFormComponent, {
      header: 'Nueva Orden Médica',
      width: '600px',
      contentStyle: { overflow: 'auto' },
      breakpoints: { '960px': '75vw', '640px': '90vw' },
      baseZIndex: 10000,
      closable: true,
      dismissableMask: true
    });
  }

  onImportCSV(): void {
    console.log('Importando CSV');
    // Implementar lógica de importación
  }

  onCreatePatient(): void {
    this.dialogRef = this.dialogService.open(PatientModalFormComponent, {
      header: 'Nuevo paciente',
      width: '600px',
      contentStyle: { overflow: 'auto' },
      breakpoints: { '960px': '75vw', '640px': '90vw' },
      baseZIndex: 10000,
      closable: true,
      dismissableMask: true,
      data: { patientId: null }
    });
  }

  // Helper methods for template
  getCardDescription(title: string): string {
    const descriptions: { [key: string]: string } = {
      'Ordenes': 'Crear y gestionar solicitudes de análisis.',
      'Resultados': 'Validar y publicar informes.',
      'Pacientes': 'Perfil, historial y consentimientos.',
      'Doctores': 'Referencias y comunicación.',
      'Inventario': 'Reactivos y existencias mínimas.',
      'Citas': 'Agenda y confirmaciones.',
      'Facturación': 'Pagos, pólizas y cortes.',
      'Analytics': 'Métricas de operación.',
      'Calidad': 'Controles y auditorías.',
      'Cierre de Caja': 'Resumen financiero y cuentas por cobrar.'
    };
    return descriptions[title] || 'Gestión y administración.';
  }

  getMetricLabel(title: string): string {
    const labels: { [key: string]: string } = {
      'Ordenes': 'Activas',
      'Resultados': 'Pendientes',
      'Pacientes': 'Nuevos hoy',
      'Doctores': 'Activos',
      'Inventario': 'Alertas',
      'Citas': 'Hoy',
      'Facturación': 'Por cobrar',
      'Catálogos': ' ',
      'Analytics': 'Período',
      'Calidad': 'Estado',
      'Cierre de Caja': 'Resumen'
    };
    return labels[title] || 'Total';
  }

  onCardClick(card: DashboardCard): void {
    if (card.route) {
      console.log(`Navegando a: ${card.route}`);
      this.router.navigate([card.route]);
    }
  }

  // Helper method for template permission checking
  hasPermission(permission: string): boolean {
    return this.authService.hasPermission(permission);
  }
}