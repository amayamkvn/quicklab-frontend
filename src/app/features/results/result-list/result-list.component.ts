import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MessageService, ConfirmationService } from 'primeng/api';
import { DialogService, DynamicDialogRef } from 'primeng/dynamicdialog';
import { ResultsService } from '../../../core/services/results.service';
import { Result, ResultStatus } from '../../../shared/interfaces';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { DataTableComponent } from '../../../shared/components/data-table/data-table.component';
import { ResultEntryModalComponent } from '../../../shared/components/result-entry-modal/result-entry-modal.component';
import { InputTextModule } from 'primeng/inputtext';
import { forkJoin } from 'rxjs';

@Component({
    selector: 'app-result-list',
    standalone: true,
    imports: [
        CommonModule,
        ToastModule,
        ConfirmDialogModule,
        PageHeaderComponent,
        DataTableComponent,
        InputTextModule
    ],
    providers: [MessageService, ConfirmationService, DialogService],
    templateUrl: './result-list.component.html',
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
export class ResultListComponent implements OnInit {
    results: any[] = [];
    loading: boolean = true;
    totalRecords: number = 0;
    pageSize: number = 10;
    currentPage: number = 1;
    fullData: any[] = [];

    cols: any[] = [];
    actions: any[] = [];
    currentFilter: string = '';

    private dialogRef: DynamicDialogRef | undefined;

    constructor(
        private resultsService: ResultsService,
        private messageService: MessageService,
        private dialogService: DialogService
    ) {}

    ngOnInit(): void {
        this.setupTable();
        this.loadResults();
    }

    setupTable(): void {
        this.cols = [
            { field: 'orderNumber', header: 'N° Orden', sortable: true },
            { field: 'patientName', header: 'Paciente', sortable: true },
            { field: 'examName', header: 'Exámenes', sortable: true },
            { field: 'createdAt', header: 'Fecha', type: 'date', sortable: true },
            {
                field: 'status',
                header: 'Estado',
                type: 'tag',
                sortable: true,
                align: 'center',
                tagConfig: {
                    getSeverity: (status: any) => this.getStatusSeverity(status),
                    getLabel: (status: any) => this.getStatusLabel(status)
                }
            },
            { field: 'actions', header: 'Acciones', type: 'actions', width: '120px', align: 'center' }
        ];

        this.actions = [
            { action: 'edit', icon: 'pi pi-pencil', class: 'p-button-warning', tooltip: 'Ingresar Resultados' }
        ];
    }

    loadResults(): void {
        this.loading = true;
        this.resultsService.findAll(1, 1000).subscribe({
            next: (res) => {
                if (res.success && res.data) {
                    // Agrupar por orderId
                    const grouped = new Map<string, any>();
                    
                    res.data.forEach((r: any) => {
                        const orderId = r.orderId;
                        if (!grouped.has(orderId)) {
                            grouped.set(orderId, {
                                ...r,
                                id: r.id, // usamos cualquier resultId, el modal cargará todos los de la orden
                                orderNumber: r.order?.orderNumber || 'N/A',
                                patientName: `${r.patient?.firstName} ${r.patient?.lastName}`,
                                examNames: [],
                                allStatuses: []
                            });
                        }
                        const group = grouped.get(orderId);
                        if (r.examType?.name) {
                            group.examNames.push(r.examType.name);
                        }
                        group.allStatuses.push(r.status);
                    });

                    this.fullData = Array.from(grouped.values()).map(g => {
                        // Calcular estado general basado en los resultados individuales
                        let generalStatus = 'pending_sample';
                        if (g.allStatuses.every((s: string) => s === 'completed' || s === 'delivered')) {
                            generalStatus = 'completed';
                        } else if (g.allStatuses.some((s: string) => s === 'resample')) {
                            generalStatus = 'resample';
                        } else if (g.allStatuses.some((s: string) => s === 'in_process' || s === 'completed')) {
                            generalStatus = 'in_process';
                        } else if (g.allStatuses.every((s: string) => s === 'pending')) {
                            generalStatus = 'pending';
                        }

                        return {
                            ...g,
                            examName: g.examNames.join(', '),
                            status: generalStatus
                        };
                    });

                    this.updatePageData(this.currentFilter);
                }
                this.loading = false;
            },
            error: (error) => {
                console.error('Error loading results', error);
                this.loading = false;
                this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar los resultados' });
            }
        });
    }

    updatePageData(filter: string = ''): void {
        let filteredData = [...this.fullData];
        if (filter) {
            const lowerFilter = filter.toLowerCase();
            filteredData = filteredData.filter(item => 
                (item.orderNumber && item.orderNumber.toLowerCase().includes(lowerFilter)) ||
                (item.patientName && item.patientName.toLowerCase().includes(lowerFilter)) ||
                (item.examName && item.examName.toLowerCase().includes(lowerFilter))
            );
        }
        this.totalRecords = filteredData.length;
        const startIndex = (this.currentPage - 1) * this.pageSize;
        this.results = filteredData.slice(startIndex, startIndex + this.pageSize);
    }

    onPageChange(event: any): void {
        this.currentPage = (event.first / event.rows) + 1;
        this.pageSize = event.rows;
        this.updatePageData(this.currentFilter);
    }

    onGlobalFilter(filterValue: string): void {
        this.currentFilter = filterValue;
        this.currentPage = 1;
        this.updatePageData(filterValue);
    }

    onTableAction(event: any): void {
        const result = event.row ?? event.data;
        if (event.action === 'edit') {
            this.dialogRef = this.dialogService.open(ResultEntryModalComponent, {
                showHeader: false,
                width: '900px',
                styleClass: 'naked-dialog',
                contentStyle: { padding: '0', borderRadius: '0.75rem', overflow: 'hidden' },
                breakpoints: { '960px': '90vw', '640px': '95vw' },
                baseZIndex: 10000,
                closable: true,
                modal: true,
                dismissableMask: true,
                data: {
                    resultId: result.id,
                    orderId: result.orderId,
                }
            });

            this.dialogRef.onClose.subscribe((saved) => {
                if (saved) {
                    this.loadResults();
                }
            });
        }
    }

    getStatusSeverity(status: string): string {
        switch (status) {
            case 'pending': return 'warn';
            case 'pending_sample': return 'warn';
            case 'in_process': return 'info';
            case 'resample': return 'danger';
            case 'completed': return 'success';
            case 'delivered': return 'secondary';
            default: return 'info';
        }
    }

    getStatusLabel(status: string): string {
        switch (status) {
            case 'pending': return 'Pendiente';
            case 'pending_sample': return 'Pend. Muestra';
            case 'in_process': return 'En Proceso';
            case 'resample': return 'Nueva Muestra';
            case 'completed': return 'Completado';
            case 'delivered': return 'Entregado';
            default: return status;
        }
    }
}
