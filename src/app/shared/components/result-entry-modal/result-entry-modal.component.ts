import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  FormArray,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { DropdownModule } from 'primeng/dropdown';
import { SkeletonModule } from 'primeng/skeleton';
import { DividerModule } from 'primeng/divider';
import { TagModule } from 'primeng/tag';
import { DynamicDialogRef, DynamicDialogConfig } from 'primeng/dynamicdialog';
import { ResultsService } from '../../../core/services/results.service';
import { ToastService } from '../../services/toast.service';
import { Result, ResultStatus } from '../../interfaces';
import { forkJoin, Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

interface ExamResultEntry {
  result: Result;
  examName: string;
  examCode: string;
  normalValues?: string;
}

@Component({
  selector: 'app-result-entry-modal',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ButtonModule,
    InputTextModule,
    DropdownModule,
    SkeletonModule,
    DividerModule,
    TagModule,
  ],
  templateUrl: './result-entry-modal.component.html',
  styleUrls: ['./result-entry-modal.component.scss'],
})
export class ResultEntryModalComponent implements OnInit {
  form!: FormGroup;
  loading = true;
  saving = false;
  examEntries: ExamResultEntry[] = [];
  orderNumber = '';
  patientName = '';
  totalExams = 0;
  completedExams = 0;
  pendingExams = 0;
  expandedIndex: number | null = null;

  statusOptions = [
    { label: 'Pendiente de Muestra', value: ResultStatus.PENDING_SAMPLE },
    { label: 'En Proceso', value: ResultStatus.IN_PROCESS },
    { label: 'Solicitar nueva muestra', value: ResultStatus.RESAMPLE },
    { label: 'Completado', value: ResultStatus.COMPLETED },
  ];

  constructor(
    private fb: FormBuilder,
    private resultsService: ResultsService,
    private toastService: ToastService,
    public ref: DynamicDialogRef,
    public config: DynamicDialogConfig
  ) {}

  ngOnInit(): void {
    const resultId: string = this.config.data?.resultId;
    const orderId: string = this.config.data?.orderId;

    if (!resultId && !orderId) {
      this.loading = false;
      return;
    }

    // First load the triggered result to get the orderId, then load all results of the order
    const initial$: Observable<any> = resultId
      ? this.resultsService.findOne(resultId)
      : of(null);

    initial$.subscribe({
      next: (res) => {
        const oid = orderId || (res?.data?.orderId);
        this.orderNumber = res?.data?.order?.orderNumber || '';
        if (oid) {
          this.loadOrderResults(oid);
        } else {
          this.loading = false;
        }
      },
      error: () => {
        this.loading = false;
      },
    });
  }

  private loadOrderResults(orderId: string): void {
    this.resultsService.findByOrder(orderId).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.totalExams = res.data.length;
          this.completedExams = res.data.filter((r: any) => r.status === ResultStatus.COMPLETED || r.status === ResultStatus.DELIVERED).length;
          this.pendingExams = res.data.filter((r: any) => r.status === ResultStatus.PENDING || r.status === ResultStatus.IN_PROCESS).length;

          // Mostrar TODOS los resultados (incluyendo completados) para permitir edición
          this.examEntries = res.data.map((r: any) => ({
            result: r,
            examName: r.examType?.name || 'Examen',
            examCode: r.examType?.code || '',
            normalValues: r.examType?.normalValues,
          }));

          if (res.data[0]?.order) {
            this.orderNumber = res.data[0].order.orderNumber;
            const patient = res.data[0].order.patient;
            if (patient) {
              this.patientName = `${patient.firstName} ${patient.lastName}`;
            }
          }

          this.buildForm();
        }
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.toastService.error('No se pudieron cargar los exámenes de la orden', 'Error');
      },
    });
  }

  private buildForm(): void {
    const groups = this.examEntries.map((entry) => {
      // Pre-fill from existing result if any
      let existingResults = '';
      if (entry.result.results) {
        if (typeof entry.result.results === 'string') {
          existingResults = entry.result.results;
        } else if (entry.result.results.valor !== undefined) {
          existingResults = entry.result.results.valor;
        } else {
          try {
            existingResults = JSON.stringify(entry.result.results);
          } catch {
            existingResults = '';
          }
        }
      }
      return this.fb.group({
        resultId: [entry.result.id],
        resultValue: [existingResults],
        observations: [entry.result.observations || ''],
        status: [
          entry.result.status === ResultStatus.PENDING
            ? ResultStatus.PENDING_SAMPLE
            : entry.result.status,
          [Validators.required],
        ],
      });
    });

    this.form = this.fb.group({
      exams: this.fb.array(groups),
    });
  }

  get examsArray(): FormArray {
    return this.form.get('exams') as FormArray;
  }

  examGroup(index: number): FormGroup {
    return this.examsArray.at(index) as FormGroup;
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const formValues = this.examsArray.value as Array<{
      resultId: string;
      resultValue: string;
      observations: string;
      status: ResultStatus;
    }>;

    let validationFailed = false;
    formValues.forEach((fv) => {
      if ((fv.status === ResultStatus.COMPLETED || fv.status === ResultStatus.DELIVERED) && (!fv.resultValue || fv.resultValue.trim() === '')) {
        validationFailed = true;
      }
    });

    if (validationFailed) {
      this.toastService.error('Para marcar como Completado, debe ingresar un resultado', 'Validación');
      return;
    }

    this.saving = true;

    const updates$: Observable<any>[] = formValues.map((fv) => {
      let parsedResult: any;
      try {
        parsedResult = JSON.parse(fv.resultValue);
      } catch {
        parsedResult = { valor: fv.resultValue };
      }

      return this.resultsService
        .update(fv.resultId, {
          results: parsedResult,
          observations: fv.observations,
          status: fv.status,
        })
        .pipe(catchError(() => of(null)));
    });

    let hasResults = false;
    formValues.forEach((fv) => {
      if (fv.resultValue && fv.resultValue.trim() !== '') {
        hasResults = true;
      }
    });

    forkJoin(updates$).subscribe({
      next: () => {
        if (hasResults) {
          this.toastService.success('Resultados guardados correctamente', 'Éxito');
        } else {
          this.toastService.success('Cambio de estado exitoso', 'Éxito');
        }
        this.ref.close(true);
      },
      error: () => {
        this.toastService.error('No se pudo guardar uno o más resultados', 'Error');
        this.saving = false;
      },
    });
  }

  getStatusSeverity(status: string): 'success' | 'info' | 'warn' | 'danger' | 'secondary' | 'contrast' {
    const map: Record<string, any> = {
      pending: 'warn',
      pending_sample: 'warn',
      in_process: 'info',
      resample: 'danger',
      completed: 'success',
      delivered: 'secondary',
    };
    return map[status] ?? 'info';
  }

  getStatusLabel(status: string): string {
    const map: Record<string, string> = {
      pending: 'Pendiente',
      pending_sample: 'Pendiente Muestra',
      in_process: 'En Proceso',
      resample: 'Nueva Muestra',
      completed: 'Completado',
      delivered: 'Entregado',
    };
    return map[status] ?? status;
  }

  close(): void {
    this.ref.close();
  }

  toggleExam(index: number, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    this.expandedIndex = this.expandedIndex === index ? null : index;
  }
}
