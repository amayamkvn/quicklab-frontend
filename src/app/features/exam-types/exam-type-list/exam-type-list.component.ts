import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';
import { TagModule } from 'primeng/tag';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { TabViewModule } from 'primeng/tabview';
import { DialogService, DynamicDialogRef } from 'primeng/dynamicdialog';
import { ExamTypesService } from '../../../core/services/exam-types.service';
import { ExamCategoriesService } from '../../../core/services/exam-categories.service';
import { PromotionsService } from '../../../core/services/promotions.service';
import { ExamType, ExamCategoryModel, Promotion, TableColumn, TableAction } from '../../../shared/interfaces';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { DataTableComponent } from '../../../shared/components/data-table/data-table.component';
import { ToastService } from '../../../shared/services/toast.service';
import { CategoryModalFormComponent } from '../../../shared/components/category-modal-form/category-modal-form.component';
import { ExamTypeModalFormComponent } from '../../../shared/components/exam-type-modal-form/exam-type-modal-form.component';
import { PromotionModalFormComponent } from '../../../shared/components/promotion-modal-form/promotion-modal-form.component';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

@Component({
    selector: 'app-exam-type-list',
    standalone: true,
    imports: [
        CommonModule,
        RouterModule,
        FormsModule,
        TableModule,
        ButtonModule,
        InputTextModule,
        TooltipModule,
        TagModule,
        ConfirmDialogModule,
        ToastModule,
        TabViewModule,
        PageHeaderComponent,
        DataTableComponent
    ],
    providers: [ConfirmationService, DialogService],
    templateUrl: './exam-type-list.component.html',
    styleUrls: ['./exam-type-list.component.scss']
})
export class ExamTypeListComponent implements OnInit, OnDestroy {
    // Tabs state
    activeTab: 'exams' | 'categories' | 'promotions' = 'exams';

    // Exam Types state
    examTypes: ExamType[] = [];
    loadingExams: boolean = true;
    totalExams: number = 0;
    pageSize: number = 10;
    currentPage: number = 1;
    searchQuery: string = '';
    private searchSubject = new Subject<string>();

    examCols: TableColumn[] = [
        { field: 'code', header: 'Código', sortable: true },
        { field: 'name', header: 'Nombre', sortable: true },
        { field: 'category.name', header: 'Categoría', sortable: true },
        { field: 'price', header: 'Precio', sortable: true, type: 'currency' },
        { field: 'sample', header: 'Muestra', sortable: true },
        { field: 'isActive', header: 'Estado', sortable: true, type: 'boolean' },
        { field: 'actions', header: 'Acciones', type: 'actions', align: 'center', width: '160px' }
    ];

    examActions: TableAction[] = [
        { action: 'edit', icon: 'pi pi-pencil', class: 'p-button-warning', tooltip: 'Editar' },
        { action: 'delete', icon: 'pi pi-trash', class: 'p-button-danger', tooltip: 'Eliminar' }
    ];

    // Categories state
    categories: ExamCategoryModel[] = [];
    allCategories: ExamCategoryModel[] = [];
    loadingCategories: boolean = true;
    categorySearchQuery: string = '';

    categoryCols: TableColumn[] = [
        { field: 'name', header: 'Nombre', sortable: true },
        { field: 'description', header: 'Descripción', sortable: true },
        { field: 'isActive', header: 'Estado', sortable: true, type: 'boolean' },
        { field: 'actions', header: 'Acciones', type: 'actions', align: 'center', width: '160px' }
    ];

    categoryActions: TableAction[] = [
        { action: 'edit', icon: 'pi pi-pencil', class: 'p-button-warning', tooltip: 'Editar' },
        { action: 'delete', icon: 'pi pi-trash', class: 'p-button-danger', tooltip: 'Eliminar' }
    ];

    // Promotions state
    promotions: Promotion[] = [];
    allPromotions: Promotion[] = [];
    loadingPromotions: boolean = true;

    promotionCols: TableColumn[] = [
        { field: 'name', header: 'Nombre', sortable: true },
        { field: 'type', header: 'Tipo', sortable: true },
        { field: 'discountPercentage', header: 'Porcentaje (%)', sortable: true, type: 'percentage' },
        { field: 'discountAmount', header: 'Monto Fijo (L)', sortable: true, type: 'currency' },
        { field: 'isActive', header: 'Estado', sortable: true, type: 'boolean' },
        { field: 'actions', header: 'Acciones', type: 'actions', align: 'center', width: '160px' }
    ];

    promotionActions: TableAction[] = [
        { action: 'edit', icon: 'pi pi-pencil', class: 'p-button-warning', tooltip: 'Editar' },
        { action: 'delete', icon: 'pi pi-trash', class: 'p-button-danger', tooltip: 'Eliminar' }
    ];

    private dialogRef: DynamicDialogRef | undefined;

    constructor(
        private examTypesService: ExamTypesService,
        private categoriesService: ExamCategoriesService,
        private promotionsService: PromotionsService,
        private confirmationService: ConfirmationService,
        private toastService: ToastService,
        private dialogService: DialogService
    ) {
        this.searchSubject.pipe(
            debounceTime(500),
            distinctUntilChanged()
        ).subscribe(query => {
            this.searchQuery = query;
            this.currentPage = 1;
            this.loadExamTypes();
        });
    }

    ngOnInit(): void {
        this.loadCategories();
        this.loadExamTypes();
        this.loadPromotions();
    }

    ngOnDestroy(): void {
        if (this.dialogRef) {
            this.dialogRef.close();
        }
    }

    // --- CATEGORIES LOGIC ---
    loadCategories(): void {
        this.loadingCategories = true;
        this.categoriesService.findAll().subscribe({
            next: (res) => {
                if (res.success) {
                    this.allCategories = res.data;
                    this.categories = res.data;
                }
                this.loadingCategories = false;
            },
            error: () => {
                this.loadingCategories = false;
                this.toastService.error('Error', 'No se pudieron cargar las categorías');
            }
        });
    }

    openNewCategory(): void {
        this.dialogRef = this.dialogService.open(CategoryModalFormComponent, {
            header: 'Nueva Categoría',
            width: '500px',
            modal: true,
            contentStyle: { overflow: 'auto' },
            breakpoints: { '960px': '75vw', '640px': '90vw' },
            baseZIndex: 10000,
            closable: true,
            dismissableMask: true,
            data: { categoryId: null }
        });

        this.dialogRef.onClose.subscribe((result) => {
            if (result) {
                this.loadCategories();
            }
        });
    }

    editCategory(category: ExamCategoryModel): void {
        this.dialogRef = this.dialogService.open(CategoryModalFormComponent, {
            header: 'Editar Categoría',
            width: '500px',
            modal: true,
            contentStyle: { overflow: 'auto' },
            breakpoints: { '960px': '75vw', '640px': '90vw' },
            baseZIndex: 10000,
            closable: true,
            dismissableMask: true,
            data: { categoryId: category.id }
        });

        this.dialogRef.onClose.subscribe((result) => {
            if (result) {
                this.loadCategories();
            }
        });
    }

    onCategoryAction(event: any): void {
        if (event.action === 'edit') this.editCategory(event.data);
        if (event.action === 'delete') this.deleteCategory(event.data);
    }

    deleteCategory(category: ExamCategoryModel): void {
        this.confirmationService.confirm({
            message: `¿Está seguro de eliminar la categoría ${category.name}?`,
            header: 'Confirmar Eliminación',
            icon: 'pi pi-exclamation-triangle',
            accept: () => {
                this.categoriesService.remove(category.id!).subscribe({
                    next: () => {
                        this.toastService.success('Éxito', 'Categoría eliminada');
                        this.loadCategories();
                    },
                    error: () => {
                        this.toastService.error('Error', 'Esta categoría puede estar en uso por un examen');
                    }
                });
            }
        });
    }

    // --- EXAM TYPES LOGIC ---
    loadExamTypes(): void {
        this.loadingExams = true;
        this.examTypesService.findAll(this.currentPage, this.pageSize, this.searchQuery)
            .subscribe({
                next: (response) => {
                    if (response.success) {
                        this.examTypes = response.data;
                        this.totalExams = this.examTypes.length; // Dynamic length from data
                    }
                    this.loadingExams = false;
                },
                error: (error) => {
                    console.error('Error loading exam types', error);
                    this.loadingExams = false;
                    this.toastService.error('Error', 'No se pudieron cargar los tipos de examen');
                }
            });
    }

    onPageChange(event: any): void {
        const page = (event.first / event.rows) + 1;
        if (this.currentPage !== page || this.pageSize !== event.rows) {
            this.currentPage = page;
            this.pageSize = event.rows;
            this.loadExamTypes();
        }
    }

    onSearch(event: any): void {
        this.searchSubject.next(event.target.value);
    }

    onExamFilter(query: string): void {
        this.searchSubject.next(query);
    }

    onCategoryFilter(query: string): void {
        const normalized = (s: string) =>
            s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
        const q = normalized(query);
        this.categories = q
            ? this.allCategories.filter(c =>
                (c.name && normalized(c.name).includes(q)) ||
                (c.description && normalized(c.description).includes(q))
              )
            : [...this.allCategories];
    }

    onPromotionFilter(query: string): void {
        const normalized = (s: string) =>
            s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
        const q = normalized(query);
        this.promotions = q
            ? this.allPromotions.filter(p =>
                (p.name && normalized(p.name).includes(q)) ||
                (p.type && normalized(p.type).includes(q))
              )
            : [...this.allPromotions];
    }

    onExamAction(event: any): void {
        if (event.action === 'edit') this.editExamType(event.data);
        if (event.action === 'delete') this.deleteExamType(event.data);
    }

    createExamType(): void {
        this.dialogRef = this.dialogService.open(ExamTypeModalFormComponent, {
            header: 'Nuevo Examen',
            width: '600px',
            modal: true,
            contentStyle: { overflow: 'auto' },
            breakpoints: { '960px': '75vw', '640px': '90vw' },
            baseZIndex: 10000,
            closable: true,
            dismissableMask: true,
            data: { examId: null }
        });

        this.dialogRef.onClose.subscribe((result) => {
            if (result) {
                this.loadExamTypes();
            }
        });
    }

    editExamType(examType: ExamType): void {
        this.dialogRef = this.dialogService.open(ExamTypeModalFormComponent, {
            header: 'Editar Examen',
            width: '600px',
            modal: true,
            contentStyle: { overflow: 'auto' },
            breakpoints: { '960px': '75vw', '640px': '90vw' },
            baseZIndex: 10000,
            closable: true,
            dismissableMask: true,
            data: { examId: examType.id }
        });

        this.dialogRef.onClose.subscribe((result) => {
            if (result) {
                this.loadExamTypes();
            }
        });
    }

    deleteExamType(examType: ExamType): void {
        this.confirmationService.confirm({
            message: `¿Está seguro de eliminar el examen ${examType.name}?`,
            header: 'Confirmar Eliminación',
            icon: 'pi pi-exclamation-triangle',
            accept: () => {
                this.examTypesService.remove(examType.id).subscribe({
                    next: () => {
                        this.toastService.success('Éxito', 'Examen eliminado correctamente');
                        this.loadExamTypes();
                    },
                    error: () => {
                        this.toastService.error('Error', 'No se pudo eliminar el examen');
                    }
                });
            }
        });
    }

    // --- PROMOTIONS LOGIC ---
    loadPromotions(): void {
        this.loadingPromotions = true;
        this.promotionsService.findAll().subscribe({
            next: (res) => {
                if (res.success) {
                    this.allPromotions = res.data;
                    this.promotions = res.data;
                }
                this.loadingPromotions = false;
            },
            error: () => {
                this.loadingPromotions = false;
                this.toastService.error('Error', 'No se pudieron cargar los descuentos');
            }
        });
    }

    openNewPromotion(): void {
        this.dialogRef = this.dialogService.open(PromotionModalFormComponent, {
            header: 'Nuevo Descuento',
            width: '520px',
            modal: true,
            contentStyle: { overflow: 'auto' },
            breakpoints: { '960px': '75vw', '640px': '90vw' },
            baseZIndex: 10000,
            closable: true,
            dismissableMask: true,
            data: { promotionId: null }
        });
        this.dialogRef.onClose.subscribe((result) => {
            if (result) this.loadPromotions();
        });
    }

    editPromotion(promotion: Promotion): void {
        this.dialogRef = this.dialogService.open(PromotionModalFormComponent, {
            header: 'Editar Descuento',
            width: '520px',
            modal: true,
            contentStyle: { overflow: 'auto' },
            breakpoints: { '960px': '75vw', '640px': '90vw' },
            baseZIndex: 10000,
            closable: true,
            dismissableMask: true,
            data: { promotionId: promotion.id }
        });
        this.dialogRef.onClose.subscribe((result) => {
            if (result) this.loadPromotions();
        });
    }

    onPromotionAction(event: any): void {
        if (event.action === 'edit') this.editPromotion(event.data);
        if (event.action === 'delete') this.deletePromotion(event.data);
    }

    deletePromotion(promotion: Promotion): void {
        this.confirmationService.confirm({
            message: `¿Está seguro de eliminar el descuento "${promotion.name}"?`,
            header: 'Confirmar Eliminación',
            icon: 'pi pi-exclamation-triangle',
            accept: () => {
                this.promotionsService.remove(promotion.id).subscribe({
                    next: () => {
                        this.toastService.success('Éxito', 'Descuento eliminado correctamente');
                        this.loadPromotions();
                    },
                    error: () => {
                        this.toastService.error('Error', 'No se pudo eliminar el descuento');
                    }
                });
            }
        });
    }
}
