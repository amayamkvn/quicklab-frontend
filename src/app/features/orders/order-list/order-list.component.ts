import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, NavigationStart } from '@angular/router';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { InputTextModule } from 'primeng/inputtext';
import { OrdersService } from '../../../core/services/orders.service';
import { Order, OrderStatus } from '../../../shared/interfaces';
import { debounceTime, distinctUntilChanged, Subject } from 'rxjs';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { DataTableComponent } from '../../../shared/components/data-table/data-table.component';
import { TableColumn, TableAction } from '../../../shared/interfaces';
import { DialogService, DynamicDialogRef } from 'primeng/dynamicdialog';
import { OrderModalFormComponent } from '../../../shared/components/order-modal-form/order-modal-form.component';
import { OrderDetailModalComponent } from '../../../shared/components/order-detail-modal/order-detail-modal.component';
import { OrderBillingModalComponent } from '../../../shared/components/order-billing-modal/order-billing-modal.component';

@Component({
    selector: 'app-order-list',
    standalone: true,
    imports: [
        CommonModule,
        ConfirmDialogModule,
        ToastModule,
        PageHeaderComponent,
        DataTableComponent,
        InputTextModule
    ],
    providers: [ConfirmationService, MessageService, DialogService],
    templateUrl: './order-list.component.html',
    styles: [`
        .tray-wrapper {
            width: 100%;
            margin-top: 1.5rem;
            background-color: #ffffff;
            border-radius: 0.75rem;
            box-shadow: 0 20px 40px rgba(42, 52, 57, 0.06);
            overflow: hidden;
            display: flex;
            flex-direction: column;
        }
        .table-container {
            flex-grow: 1;
            overflow-x: auto;
            padding-top: 0.5rem;
        }
        ::ng-deep .table-container .table-wrapper {
            width: 100% !important;
            margin: 0 !important;
            box-shadow: none !important;
            border-radius: 0 !important;
            background: transparent !important;
            border: none !important;
        }
        ::ng-deep .table-container .p-datatable-header {
            padding: 1.25rem 2rem !important;
            border: none !important;
        }
        ::ng-deep .table-container .p-datatable .p-datatable-thead > tr > th {
            padding: 1rem 2rem !important;
        }
        ::ng-deep .table-container .p-datatable .p-datatable-tbody > tr > td {
            padding: 1.25rem 2rem !important;
        }
    `]
})
export class OrderListComponent implements OnInit, OnDestroy {
    orders: Order[] = [];
    loading: boolean = true;
    totalRecords: number = 0;
    pageSize: number = 10;
    currentPage: number = 1;
    searchQuery: string = '';

    cols: TableColumn[] = [];
    actions: TableAction[] = [];

    private searchSubject = new Subject<string>();
    private dialogRef: DynamicDialogRef | undefined;
    private routerSub: Subscription | undefined;

    constructor(
        private ordersService: OrdersService,
        private router: Router,
        private confirmationService: ConfirmationService,
        private messageService: MessageService,
        private dialogService: DialogService
    ) {
        this.searchSubject.pipe(
            debounceTime(500),
            distinctUntilChanged()
        ).subscribe(query => {
            this.searchQuery = query;
            this.currentPage = 1;
            this.loadOrders();
        });

        // Close dialog if user navigates away
        this.routerSub = this.router.events.pipe(
            filter(event => event instanceof NavigationStart)
        ).subscribe(() => {
            this.dialogRef?.close();
        });
    }

    ngOnInit(): void {
        this.setupTable();
        this.loadOrders();
    }

    ngOnDestroy(): void {
        this.routerSub?.unsubscribe();
        this.dialogRef?.close();
    }

    setupTable(): void {
        this.cols = [
            { field: 'orderNumber', header: 'N° Orden', sortable: true },
            { field: 'patientFullName', header: 'Paciente', sortable: true },
            { field: 'createdAt', header: 'Fecha', type: 'date', sortable: true },
            { field: 'totalAmount', header: 'Total', type: 'currency', sortable: true },
            {
                field: 'status',
                header: 'Estado',
                type: 'tag',
                sortable: true,
                align: 'center',
                tagConfig: {
                    getSeverity: (status) => this.getStatusSeverity(status),
                    getLabel: (status) => this.getStatusLabel(status)
                }
            },
            {
                field: 'paymentStatus', header: 'Estado Pago', type: 'tag', sortable: true, align: 'center',
                tagConfig: {
                    getSeverity: (status: string) => this.getPaymentStatusSeverity(status),
                    getLabel: (status: string) => this.getPaymentStatusLabel(status)
                }
            },
            { field: 'actions', header: 'Acciones', type: 'actions', width: '150px', align: 'center' }
        ];

        this.actions = [
            { action: 'view', icon: 'pi pi-eye', class: 'p-button-info', tooltip: 'Ver Detalle' },
            { action: 'billing', icon: 'pi pi-wallet', class: 'p-button-success', tooltip: 'Facturación' }
        ];
    }

    loadOrders(): void {
        this.loading = true;
        this.ordersService.findAll(this.currentPage, this.pageSize, this.searchQuery)
            .subscribe({
                next: (response) => {
                    if (response.success) {
                        this.orders = response.data.map(order => ({
                            ...order,
                            patientFullName: order.patient ? `${order.patient.firstName} ${order.patient.lastName}` : ''
                        }));
                        this.totalRecords = this.orders.length; // Dynamic length from data
                    }
                    this.loading = false;
                },
                error: (error) => {
                    console.error('Error loading orders', error);
                    this.loading = false;
                    this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar las ordenes' });
                }
            });
    }

    onPageChange(event: any): void {
        this.currentPage = (event.first / event.rows) + 1;
        this.pageSize = event.rows;
        this.loadOrders();
    }

    onGlobalFilter(query: string): void {
        this.searchSubject.next(query);
    }

    onTableAction(event: { action: string, data: any }): void {
        switch (event.action) {
            case 'view':
                this.viewOrder(event.data);
                break;
            case 'billing':
                this.openBilling(event.data);
                break;
            case 'delete':
                this.deleteOrder(event.data);
                break;
        }
    }

    createOrder(): void {
        this.dialogRef = this.dialogService.open(OrderModalFormComponent, {
            header: 'Nueva Orden Médica',
            width: '600px',
            contentStyle: { overflow: 'auto' },
            breakpoints: { '960px': '75vw', '640px': '90vw' },
            baseZIndex: 10000,
            closable: true,
            dismissableMask: true
        });

        this.dialogRef.onClose.subscribe((result) => {
            if (result) {
                this.loadOrders();
            }
        });
    }

    viewOrder(order: Order): void {
        this.dialogRef = this.dialogService.open(OrderDetailModalComponent, {
            showHeader: false,
            width: '950px',
            styleClass: 'naked-dialog',
            contentStyle: { padding: '0', borderRadius: '0.75rem', overflow: 'hidden' },
            breakpoints: { '960px': '90vw', '640px': '95vw' },
            baseZIndex: 10000,
            closable: true,
            dismissableMask: true,
            data: { orderId: order.id }
        });
    }

    openBilling(order: Order): void {
        this.dialogRef = this.dialogService.open(OrderBillingModalComponent, {
            header: 'Facturación',
            width: '800px',
            contentStyle: { overflow: 'auto' },
            breakpoints: { '960px': '85vw', '640px': '95vw' },
            baseZIndex: 10000,
            closable: true,
            dismissableMask: true,
            data: { orderId: order.id }
        });

        this.dialogRef.onClose.subscribe(() => {
            // Always reload orders when billing modal closes.
            // This ensures data is fresh even if the user closed the modal via the 'X' button
            // after registering a payment.
            this.loadOrders();
        });
    }

    deleteOrder(order: Order): void {
        this.confirmationService.confirm({
            message: `¿Está seguro de eliminar la orden #${order.orderNumber}?`,
            header: 'Confirmar Eliminación',
            icon: 'pi pi-exclamation-triangle',
            accept: () => {
                this.ordersService.remove(order.id).subscribe({
                    next: () => {
                        this.messageService.add({ severity: 'success', summary: 'Éxito', detail: 'Orden eliminada correctamente' });
                        this.loadOrders();
                    },
                    error: () => {
                        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo eliminar la orden' });
                    }
                });
            }
        });
    }

    getStatusSeverity(status: OrderStatus): any {
        switch (status) {
            case OrderStatus.COMPLETED:
                return 'success';
            case OrderStatus.PENDING:
                return 'warn';
            case OrderStatus.IN_PROGRESS:
                return 'info';
            case OrderStatus.CANCELLED:
                return 'danger';
            default:
                return 'info';
        }
    }

    getStatusLabel(status: OrderStatus): string {
        switch (status) {
            case OrderStatus.COMPLETED:
                return 'Completada';
            case OrderStatus.PENDING:
                return 'Pendiente';
            case OrderStatus.IN_PROGRESS:
                return 'En Proceso';
            case OrderStatus.CANCELLED:
                return 'Cancelada';
            default:
                return status;
        }
    }

    getPaymentStatusSeverity(status: string): string {
        switch (status) {
            case 'paid': return 'success';
            case 'partial': return 'warn';
            case 'unpaid': return 'danger';
            default: return 'info';
        }
    }

    getPaymentStatusLabel(status: string): string {
        switch (status) {
            case 'paid': return 'Pagado';
            case 'partial': return 'Parcial';
            case 'unpaid': return 'Sin Pago';
            default: return status;
        }
    }
}
