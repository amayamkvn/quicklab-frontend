import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputTextarea } from 'primeng/inputtextarea';
import { DropdownModule } from 'primeng/dropdown';
import { DynamicDialogRef, DynamicDialogConfig } from 'primeng/dynamicdialog';
import { ExamCategoriesService } from '../../../core/services/exam-categories.service';
import { ToastService } from '../../../shared/services/toast.service';
import { ExamCategoryModel } from '../../../shared/interfaces';

@Component({
  selector: 'app-category-modal-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ButtonModule,
    InputTextModule,
    InputTextarea,
    DropdownModule
  ],
  templateUrl: './category-modal-form.component.html',
  styleUrls: ['./category-modal-form.component.scss']
})
export class CategoryModalFormComponent implements OnInit {
  categoryForm: FormGroup;
  isEditMode: boolean = false;
  categoryId: string | null = null;
  loading: boolean = false;

  statusOptions = [
    { label: 'Activo', value: true },
    { label: 'Inactivo', value: false }
  ];

  constructor(
    private fb: FormBuilder,
    private categoriesService: ExamCategoriesService,
    private toastService: ToastService,
    public ref: DynamicDialogRef,
    public config: DynamicDialogConfig
  ) {
    this.categoryForm = this.fb.group({
      name: ['', [Validators.required, Validators.maxLength(50)]],
      description: ['', [Validators.maxLength(255)]],
      isActive: [true]
    });
  }

  ngOnInit(): void {
    if (this.config.data?.categoryId) {
      this.isEditMode = true;
      this.categoryId = this.config.data.categoryId;
      this.loadCategoryData();
    }
  }

  loadCategoryData(): void {
    this.loading = true;
    this.categoriesService.findOne(this.categoryId!).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          const cat = response.data;
          this.categoryForm.patchValue({
            name: cat.name,
            description: cat.description,
            isActive: cat.isActive !== false
          });
        }
        this.loading = false;
      },
      error: () => {
        this.toastService.error('No se pudo cargar la información de la categoría', 'Error');
        this.loading = false;
        this.ref.close();
      }
    });
  }

  onSubmit(): void {
    if (this.categoryForm.invalid) {
      this.categoryForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    const categoryData = this.categoryForm.value;

    if (this.isEditMode && this.categoryId) {
      this.categoriesService.update(this.categoryId, categoryData).subscribe({
        next: (response) => {
          this.toastService.success('Categoría actualizada correctamente', 'Éxito');
          this.ref.close(response.data);
        },
        error: (err) => {
          const msg = err?.error?.message || 'No se pudo actualizar la categoría';
          this.toastService.error(msg, 'Error');
          this.loading = false;
        }
      });
    } else {
      this.categoriesService.create(categoryData).subscribe({
        next: (response) => {
          this.toastService.success('Categoría creada correctamente', 'Éxito');
          this.ref.close(response.data);
        },
        error: (err) => {
          const msg = err?.error?.message || 'No se pudo crear la categoría';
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
