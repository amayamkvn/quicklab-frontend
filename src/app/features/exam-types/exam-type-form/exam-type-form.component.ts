import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputTextarea } from 'primeng/inputtextarea';
import { DropdownModule } from 'primeng/dropdown';
import { CheckboxModule } from 'primeng/checkbox';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { ExamTypesService } from '../../../core/services/exam-types.service';
import { ExamCategoryModel } from '../../../shared/interfaces';


@Component({
    selector: 'app-exam-type-form',
    standalone: true,
    imports: [
        CommonModule,
        ReactiveFormsModule,
        RouterModule,
        ButtonModule,
        InputTextModule,
        InputTextarea,
        DropdownModule,
        CheckboxModule,
        ToastModule
    ],
    providers: [MessageService],
    templateUrl: './exam-type-form.component.html'
})
export class ExamTypeFormComponent implements OnInit {
    examForm: FormGroup;
    isEditMode: boolean = false;
    examId: string | null = null;
    loading: boolean = false;

    // Categories loaded from the API (exam_categories table)
    categories: { label: string; value: string }[] = [];
    categoriesLoading: boolean = false;

    constructor(
        private fb: FormBuilder,
        private examTypesService: ExamTypesService,
        private route: ActivatedRoute,
        private router: Router,
        private messageService: MessageService
    ) {
        this.examForm = this.fb.group({
            name: ['', [Validators.required, Validators.maxLength(255)]],
            categoryId: [null, [Validators.required]],
            price: [null, [Validators.required, Validators.min(0)]],
            sample: ['', [Validators.maxLength(50)]],
            normalValues: [''],
            description: [''],
            isActive: [true],
        });
    }

    ngOnInit(): void {
        this.loadCategories();

        this.examId = this.route.snapshot.paramMap.get('id');
        if (this.examId) {
            this.isEditMode = true;
            this.loadExamType(this.examId);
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
            error: (error) => {
                console.error('Error loading categories', error);
                this.messageService.add({ severity: 'warn', summary: 'Advertencia', detail: 'No se pudieron cargar las categorías' });
                this.categoriesLoading = false;
            }
        });
    }

    loadExamType(id: string): void {
        this.loading = true;
        this.examTypesService.findOne(id).subscribe({
            next: (response) => {
                if (response.success && response.data) {
                    this.examForm.patchValue({
                        name: response.data.name,
                        categoryId: response.data.categoryId,
                        price: response.data.price,
                        sample: response.data.sample,
                        normalValues: response.data.normalValues,
                        description: response.data.description,
                        isActive: response.data.isActive,
                    });
                }
                this.loading = false;
            },
            error: (error) => {
                console.error('Error loading exam type', error);
                this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo cargar la información del examen' });
                this.loading = false;
            }
        });
    }

    onSubmit(): void {
        if (this.examForm.invalid) {
            this.examForm.markAllAsTouched();
            return;
        }

        this.loading = true;
        const examData = { ...this.examForm.value };

        // Limpiar campos opcionales que vienen como strings vacíos para evitar error de validación @Length
        ['sample', 'normalValues', 'description', 'code'].forEach(key => {
            if (examData[key] === '') {
                delete examData[key];
            }
        });

        if (this.isEditMode && this.examId) {
            this.examTypesService.update(this.examId, examData).subscribe({
                next: () => {
                    this.messageService.add({ severity: 'success', summary: 'Éxito', detail: 'Examen actualizado correctamente' });
                    setTimeout(() => this.router.navigate(['/app/exam-types']), 1500);
                },
                error: (error) => {
                    console.error('Error updating exam type', error);
                    this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo actualizar el examen' });
                    this.loading = false;
                }
            });
        } else {
            this.examTypesService.create(examData).subscribe({
                next: () => {
                    this.messageService.add({ severity: 'success', summary: 'Éxito', detail: 'Examen creado correctamente' });
                    setTimeout(() => this.router.navigate(['/app/exam-types']), 1500);
                },
                error: (error) => {
                    console.error('Error creating exam type', error);
                    this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo crear el examen' });
                    this.loading = false;
                }
            });
        }
    }

    onCancel(): void {
        this.router.navigate(['/app/exam-types']);
    }
}
