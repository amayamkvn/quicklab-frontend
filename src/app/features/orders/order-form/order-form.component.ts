import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormArray } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextarea } from 'primeng/inputtextarea';
import { CalendarModule } from 'primeng/calendar';
import { DropdownModule } from 'primeng/dropdown';
import { AutoCompleteModule } from 'primeng/autocomplete';
import { TableModule } from 'primeng/table';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { OrdersService } from '../../../core/services/orders.service';
import { PatientsService } from '../../../core/services/patients.service';
import { ExamTypesService } from '../../../core/services/exam-types.service';
import { Patient, ExamType } from '../../../shared/interfaces';

@Component({
    selector: 'app-order-form',
    standalone: true,
    imports: [
        CommonModule,
        ReactiveFormsModule,
        RouterModule,
        ButtonModule,
        InputTextModule,
        InputNumberModule,
        InputTextarea,
        CalendarModule,
        DropdownModule,
        AutoCompleteModule,
        TableModule,
        ToastModule
    ],
    providers: [MessageService],
    templateUrl: './order-form.component.html'
})
export class OrderFormComponent implements OnInit {
    orderForm: FormGroup;
    isEditMode: boolean = false;
    orderId: string | null = null;
    loading: boolean = false;

    // Data sources
    filteredPatients: Patient[] = [];
    availableExams: ExamType[] = [];
    selectedExams: ExamType[] = [];

    constructor(
        private fb: FormBuilder,
        private ordersService: OrdersService,
        private patientsService: PatientsService,
        private examTypesService: ExamTypesService,
        private route: ActivatedRoute,
        private router: Router,
        private messageService: MessageService
    ) {
        this.orderForm = this.fb.group({
            patient: [null, [Validators.required]],
            observations: [''],
        });
    }

    ngOnInit(): void {
        this.loadExams();
        this.orderId = this.route.snapshot.paramMap.get('id');
        // Note: Editing orders is complex because of relations. 
        // For this implementation, we might focus on Creation primarily or simple Edit.
        // If ID exists but it's not 'new', it's edit.
        if (this.orderId && this.orderId !== 'new') {
            // Edit mode implementation would go here
            // For now, let's assume we are creating or just basic edit
        }
    }

    loadExams(): void {
        this.examTypesService.findAll(1, 1000).subscribe({
            next: (response) => {
                if (response.success) {
                    this.availableExams = response.data.filter(e => e.isActive);
                }
            }
        });
    }

    filterPatients(event: any): void {
        const query = event.query;
        this.patientsService.findAll(1, 10, query).subscribe({
            next: (response) => {
                if (response.success) {
                    this.filteredPatients = response.data;
                }
            }
        });
    }

    addExam(exam: ExamType): void {
        if (!this.selectedExams.find(e => e.id === exam.id)) {
            this.selectedExams.push(exam);
            this.calculateTotal();
        }
    }

    removeExam(exam: ExamType): void {
        this.selectedExams = this.selectedExams.filter(e => e.id !== exam.id);
        this.calculateTotal();
    }

    get totalAmount(): number {
        return this.selectedExams.reduce((sum, exam) => sum + Number(exam.price), 0);
    }

    calculateTotal(): void {
        // Trigger change detection if needed or just rely on getter
    }

    onSubmit(): void {
        if (this.orderForm.invalid) {
            this.orderForm.markAllAsTouched();
            this.messageService.add({ severity: 'warn', summary: 'Atención', detail: 'Complete los campos requeridos' });
            return;
        }

        if (this.selectedExams.length === 0) {
            this.messageService.add({ severity: 'warn', summary: 'Atención', detail: 'Debe seleccionar al menos un examen' });
            return;
        }

        this.loading = true;
        const formValue = this.orderForm.value;

        const orderData: any = {
            patientId: formValue.patient.id,
            observations: formValue.observations,
            exams: this.selectedExams.map(e => ({
                examTypeId: e.id
            }))
        };

        this.ordersService.create(orderData).subscribe({
            next: (response) => {
                this.messageService.add({ severity: 'success', summary: 'Éxito', detail: 'Orden creada correctamente' });
                setTimeout(() => this.router.navigate(['/app/orders']), 1500);
            },
            error: (error) => {
                console.error('Error creating order', error);
                this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo crear la orden' });
                this.loading = false;
            }
        });
    }

    onCancel(): void {
        this.router.navigate(['/app/orders']);
    }
}
