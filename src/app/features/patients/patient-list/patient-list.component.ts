import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, NavigationStart } from '@angular/router';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { InputTextModule } from 'primeng/inputtext';
import { PatientsService } from '../../../core/services/patients.service';
import { Patient } from '../../../shared/interfaces';
import { debounceTime, distinctUntilChanged, Subject } from 'rxjs';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { DataTableComponent } from '../../../shared/components/data-table/data-table.component';
import { TableColumn, TableAction } from '../../../shared/interfaces';
import { DialogService, DynamicDialogRef } from 'primeng/dynamicdialog';
import { PatientModalFormComponent } from '../../../shared/components/patient-modal-form/patient-modal-form.component';
import { PatientDetailModalComponent } from '../../../shared/components/patient-detail-modal/patient-detail-modal.component';

@Component({
    selector: 'app-patient-list',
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
    templateUrl: './patient-list.component.html',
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
export class PatientListComponent implements OnInit, OnDestroy {
    patients: Patient[] = [];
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
        private patientsService: PatientsService,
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
            this.loadPatients();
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
        this.loadPatients();
    }

    ngOnDestroy(): void {
        this.routerSub?.unsubscribe();
        this.dialogRef?.close();
    }

    setupTable(): void {
        this.cols = [
            { field: 'firstName', header: 'Nombre', sortable: true },
            { field: 'documentNumber', header: 'Documento', sortable: true },
            { field: 'age', header: 'Edad', sortable: false },
            { field: 'phone', header: 'Teléfono', sortable: false },
            { field: 'isActive', header: 'Estado', type: 'boolean', sortable: true, align: 'center' },
            { field: 'actions', header: 'Acciones', type: 'actions', width: '150px', align: 'center' }
        ];

        this.actions = [
            { action: 'view', icon: 'pi pi-eye', class: 'p-button-info', tooltip: 'Ver Detalle' },
            { action: 'edit', icon: 'pi pi-pencil', class: 'p-button-warning', tooltip: 'Editar' }
        ];
    }

    loadPatients(): void {
        this.loading = true;
        this.patientsService.findAll(this.currentPage, this.pageSize, this.searchQuery)
            .subscribe({
                next: (response) => {
                    if (response.success) {
                        this.patients = response.data.map((p: any) => ({
                            ...p,
                            firstName: `${p.firstName} ${p.lastName}`,
                        }));
                        this.totalRecords = this.patients.length;
                    }
                    this.loading = false;
                },
                error: (error) => {
                    console.error('Error loading patients', error);
                    this.loading = false;
                    this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar los pacientes' });
                }
            });
    }

    onPageChange(event: any): void {
        this.currentPage = (event.first / event.rows) + 1;
        this.pageSize = event.rows;
        this.loadPatients();
    }

    onGlobalFilter(query: string): void {
        this.searchSubject.next(query);
    }

    onTableAction(event: { action: string, data: any }): void {
        switch (event.action) {
            case 'view':
                this.viewPatient(event.data);
                break;
            case 'edit':
                this.editPatient(event.data);
                break;
            case 'delete':
                this.deletePatient(event.data);
                break;
        }
    }

    createPatient(): void {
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

        this.dialogRef.onClose.subscribe((result) => {
            if (result) {
                this.loadPatients();
            }
        });
    }

    editPatient(patient: Patient): void {
        this.dialogRef = this.dialogService.open(PatientModalFormComponent, {
            header: 'Editar Paciente',
            width: '600px',
            contentStyle: { overflow: 'auto' },
            breakpoints: { '960px': '75vw', '640px': '90vw' },
            baseZIndex: 10000,
            closable: true,
            dismissableMask: true,
            data: { patientId: patient.id }
        });

        this.dialogRef.onClose.subscribe((result) => {
            if (result) {
                this.loadPatients();
            }
        });
    }

    viewPatient(patient: Patient): void {
        this.dialogRef = this.dialogService.open(PatientDetailModalComponent, {
            showHeader: false,
            width: '750px',
            styleClass: 'naked-dialog',
            contentStyle: { padding: '0', borderRadius: '0.75rem', overflow: 'hidden' },
            breakpoints: { '960px': '80vw', '640px': '95vw' },
            baseZIndex: 10000,
            closable: true,
            dismissableMask: true,
            data: { patientId: patient.id }
        });
    }

    deletePatient(patient: Patient): void {
        this.confirmationService.confirm({
            message: `¿Está seguro de eliminar al paciente ${patient.firstName} ${patient.lastName}?`,
            header: 'Confirmar Eliminación',
            icon: 'pi pi-exclamation-triangle',
            accept: () => {
                this.patientsService.remove(patient.id).subscribe({
                    next: () => {
                        this.messageService.add({ severity: 'success', summary: 'Éxito', detail: 'Paciente eliminado correctamente' });
                        this.loadPatients();
                    },
                    error: () => {
                        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo eliminar el paciente' });
                    }
                });
            }
        });
    }
}
