import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { PatientsService } from '../../../core/services/patients.service';
import { Patient } from '../../../shared/interfaces';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { DataTableComponent } from '../../../shared/components/data-table/data-table.component';
import { InputTextModule } from 'primeng/inputtext';

@Component({
    selector: 'app-record-list',
    standalone: true,
    imports: [
        CommonModule,
        ToastModule,
        PageHeaderComponent,
        DataTableComponent,
        InputTextModule
    ],
    providers: [MessageService],
    templateUrl: './record-list.component.html',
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
export class RecordListComponent implements OnInit {
    patients: any[] = [];
    loading: boolean = true;
    totalRecords: number = 0;
    pageSize: number = 10;
    currentPage: number = 1;
    fullData: any[] = [];
    currentFilter: string = '';

    cols: any[] = [];
    actions: any[] = [];

    constructor(
        private patientsService: PatientsService,
        private router: Router,
        private messageService: MessageService
    ) {}

    ngOnInit(): void {
        this.setupTable();
        this.loadPatients();
    }

    setupTable(): void {
        this.cols = [
            { field: 'fullName', header: 'Paciente', sortable: true },
            { field: 'documentNumber', header: 'Documento', sortable: true },
            { field: 'age', header: 'Edad', sortable: true },
            { field: 'phone', header: 'Teléfono', sortable: true },
            { field: 'actions', header: 'Acciones', type: 'actions', width: '120px', align: 'center' }
        ];

        this.actions = [
            { action: 'view', icon: 'pi pi-folder-open', class: 'p-button-info', tooltip: 'Ver Expediente' }
        ];
    }

    loadPatients(): void {
        this.loading = true;
        this.patientsService.findAll(1, 1000).subscribe({
            next: (response) => {
                if (response.success) {
                    this.fullData = response.data.map((patient: Patient) => ({
                        ...patient,
                        fullName: `${patient.firstName} ${patient.lastName}`
                    }));
                    this.totalRecords = this.fullData.length;
                    this.updatePageData(this.currentFilter);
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

    updatePageData(filter: string = ''): void {
        let filteredData = [...this.fullData];
        if (filter) {
            const lowerFilter = filter.toLowerCase();
            filteredData = filteredData.filter(item => 
                (item.fullName && item.fullName.toLowerCase().includes(lowerFilter)) ||
                (item.documentNumber && item.documentNumber.toLowerCase().includes(lowerFilter)) ||
                (item.phone && item.phone.toLowerCase().includes(lowerFilter))
            );
        }
        this.totalRecords = filteredData.length;
        const startIndex = (this.currentPage - 1) * this.pageSize;
        this.patients = filteredData.slice(startIndex, startIndex + this.pageSize);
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
        const patient = event.data;
        if (event.action === 'view') {
            this.router.navigate([`/app/records/${patient.id}`]);
        }
    }
}
