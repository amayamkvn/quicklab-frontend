import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextarea } from 'primeng/inputtextarea';
import { CalendarModule } from 'primeng/calendar';
import { AutoCompleteModule } from 'primeng/autocomplete';
import { TableModule } from 'primeng/table';
import { DropdownModule } from 'primeng/dropdown';
import { ToastModule } from 'primeng/toast';
import { DynamicDialogRef, DynamicDialogConfig } from 'primeng/dynamicdialog';
import { OrdersService } from '../../../core/services/orders.service';
import { PatientsService } from '../../../core/services/patients.service';
import { ExamTypesService } from '../../../core/services/exam-types.service';
import { Patient, ExamType } from '../../../shared/interfaces';
import { ToastService } from '../../../shared/services/toast.service';

@Component({
  selector: 'app-order-modal-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    ButtonModule,
    InputNumberModule,
    InputTextarea,
    CalendarModule,
    AutoCompleteModule,
    TableModule,
    DropdownModule,
    ToastModule
  ],
  templateUrl: './order-modal-form.component.html',
  styleUrls: ['./order-modal-form.component.scss']
})
export class OrderModalFormComponent implements OnInit {
  orderForm: FormGroup;
  loading: boolean = false;

  filteredPatients: Patient[] = [];
  availableExams: ExamType[] = [];
  selectedExams: ExamType[] = [];

  constructor(
    private fb: FormBuilder,
    private ordersService: OrdersService,
    private patientsService: PatientsService,
    private examTypesService: ExamTypesService,
    public toastService: ToastService,
    public ref: DynamicDialogRef,
    public config: DynamicDialogConfig
  ) {
    this.orderForm = this.fb.group({
      patient: [null, [Validators.required]],
      observations: ['']
    });
  }

  ngOnInit(): void {
    this.loadExams();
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

  currentSelectedExam: ExamType | null = null;

  addExam(exam: ExamType): void {
    if (exam && !this.selectedExams.find(e => e.id === exam.id)) {
      this.selectedExams.push(exam);
    }

    // Reset dropdown selection
    setTimeout(() => {
      this.currentSelectedExam = null;
    });
  }

  removeExam(exam: ExamType): void {
    this.selectedExams = this.selectedExams.filter(e => e.id !== exam.id);
    this.currentSelectedExam = null; // Clear the dropdown
  }

  get totalAmount(): number {
    return this.selectedExams.reduce((sum, exam) => sum + Number(exam.price), 0);
  }

  onSubmit(): void {
    if (this.orderForm.invalid) {
      this.orderForm.markAllAsTouched();
      this.toastService.warn('Complete los campos requeridos');
      return;
    }

    if (this.selectedExams.length === 0) {
      this.toastService.warn('Debe seleccionar al menos un examen');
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
        this.toastService.success('Orden creada correctamente');
        this.ref.close(true);
      },
      error: (error) => {
        console.error('Error creating order', error);
        this.toastService.error('No se pudo crear la orden');
        this.loading = false;
      }
    });
  }

  onCancel(): void {
    this.ref.close(false);
  }
}
