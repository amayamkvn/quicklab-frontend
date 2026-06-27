import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputTextarea } from 'primeng/inputtextarea';
import { DropdownModule } from 'primeng/dropdown';
import { DynamicDialogRef, DynamicDialogConfig } from 'primeng/dynamicdialog';
import { ExamTypesService } from '../../../core/services/exam-types.service';
import { ToastService } from '../../../shared/services/toast.service';
import { ExamCategoryModel } from '../../../shared/interfaces';

@Component({
  selector: 'app-exam-type-modal-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ButtonModule,
    InputTextModule,
    InputTextarea,
    DropdownModule,
  ],
  templateUrl: './exam-type-modal-form.component.html',
  styleUrls: ['./exam-type-modal-form.component.scss']
})
export class ExamTypeModalFormComponent implements OnInit {
  examForm: FormGroup;
  isEditMode: boolean = false;
  examId: string | null = null;
  loading: boolean = false;

  categories: { label: string; value: string }[] = [];
  categoriesLoading: boolean = false;

  statusOptions = [
    { label: 'Activo', value: true },
    { label: 'Inactivo', value: false }
  ];

  constructor(
    private fb: FormBuilder,
    private examTypesService: ExamTypesService,
    private toastService: ToastService,
    public ref: DynamicDialogRef,
    public config: DynamicDialogConfig
  ) {
    this.examForm = this.fb.group({
      name: ['', [Validators.required, Validators.maxLength(255)]],
      categoryId: [null, [Validators.required]],
      price: [null, [Validators.required, Validators.min(0)]],
      sample: ['', [Validators.maxLength(50)]],
      normalValues: [''],
      unit: ['', [Validators.maxLength(50)]],
      description: [''],
      isActive: [true],
    });
  }

  ngOnInit(): void {
    this.loadCategories();

    if (this.config.data?.examId) {
      this.isEditMode = true;
      this.examId = this.config.data.examId;
      this.loadExamData();
    }
  }

  loadCategories(): void {
    this.categoriesLoading = true;
    this.examTypesService.findCategories().subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.categories = (response.data as ExamCategoryModel[]).map(cat => ({
            label: cat.name,
            value: cat.id
          }));
        }
        this.categoriesLoading = false;
      },
      error: () => {
        this.toastService.error('Advertencia', 'No se pudieron cargar las categorías');
        this.categoriesLoading = false;
      }
    });
  }

  loadExamData(): void {
    this.loading = true;
    this.examTypesService.findOne(this.examId!).subscribe({
        next: (response) => {
            if (response.success && response.data) {
                this.examForm.patchValue({
                    name: response.data.name,
                    categoryId: response.data.categoryId,
                    price: response.data.price,
                    sample: response.data.sample,
                    normalValues: response.data.normalValues,
                    unit: response.data.unit,
                    description: response.data.description,
                    isActive: response.data.isActive,
                });
            }
            this.loading = false;
        },
        error: () => {
            this.toastService.error('Error', 'No se pudo cargar la información del examen');
            this.loading = false;
            this.ref.close();
        }
    });
  }

  onSubmit(): void {
    if (this.examForm.invalid) {
      this.examForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    const examData = this.examForm.value;

    if (this.isEditMode && this.examId) {
      this.examTypesService.update(this.examId, examData).subscribe({
        next: (response) => {
          this.toastService.success('Examen actualizado correctamente', 'Éxito');
          this.ref.close(response.data);
        },
        error: (err) => {
          const msg = err?.error?.message || 'No se pudo actualizar el examen';
          this.toastService.error(msg, 'Error');
          this.loading = false;
        }
      });
    } else {
      this.examTypesService.create(examData).subscribe({
        next: (response) => {
          this.toastService.success('Examen creado correctamente', 'Éxito');
          this.ref.close(response.data);
        },
        error: (err) => {
          const msg = err?.error?.message || 'No se pudo crear el examen';
          this.toastService.error(msg, 'Error');
          this.loading = false;
        }
      });
    }
  }

  onCancel(): void {
    this.ref.close();
  }
}
