import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputTextarea } from 'primeng/inputtextarea';
import { DropdownModule } from 'primeng/dropdown';
import { CardModule } from 'primeng/card';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { ResultsService } from '../../../core/services/results.service';
import { Result, ResultStatus } from '../../../shared/interfaces';

@Component({
    selector: 'app-result-entry',
    standalone: true,
    imports: [
        CommonModule,
        ReactiveFormsModule,
        RouterModule,
        ButtonModule,
        InputTextModule,
        InputTextarea,
        DropdownModule,
        CardModule,
        ToastModule
    ],
    providers: [MessageService],
    templateUrl: './result-entry.component.html'
})
export class ResultEntryComponent implements OnInit {
    resultForm: FormGroup;
    resultId: string | null = null;
    result: Result | null = null;
    loading: boolean = false;

    statuses = [
        { label: 'Pendiente de Muestra', value: ResultStatus.PENDING_SAMPLE },
        { label: 'En Proceso', value: ResultStatus.IN_PROCESS },
        { label: 'Solicitar nueva muestra', value: ResultStatus.RESAMPLE },
        { label: 'Completado', value: ResultStatus.COMPLETED },
    ];

    constructor(
        private fb: FormBuilder,
        private resultsService: ResultsService,
        private route: ActivatedRoute,
        private router: Router,
        private messageService: MessageService
    ) {
        this.resultForm = this.fb.group({
            results: ['', [Validators.required]],
            observations: [''],
            status: [ResultStatus.PENDING_SAMPLE, [Validators.required]]
        });
    }

    ngOnInit(): void {
        this.resultId = this.route.snapshot.paramMap.get('id');
        if (this.resultId) {
            this.loadResult(this.resultId);
        }
    }

    loadResult(id: string): void {
        this.loading = true;
        this.resultsService.findOne(id).subscribe({
            next: (response) => {
                if (response.success) {
                    this.result = response.data;

                    // Format results JSON to string for textarea
                    let resultsStr = '';
                    if (this.result.results) {
                        try {
                            resultsStr = JSON.stringify(this.result.results, null, 2);
                        } catch (e) {
                            resultsStr = String(this.result.results);
                        }
                    }

                    this.resultForm.patchValue({
                        results: resultsStr,
                        observations: this.result.observations,
                        status: this.result.status
                    });
                }
                this.loading = false;
            },
            error: (error) => {
                console.error('Error loading result', error);
                this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo cargar el resultado' });
                this.loading = false;
            }
        });
    }

    onSubmit(): void {
        if (this.resultForm.invalid) {
            this.resultForm.markAllAsTouched();
            return;
        }

        this.loading = true;
        const formValue = this.resultForm.value;

        // Parse results string back to JSON
        let resultsJson: any;
        try {
            resultsJson = JSON.parse(formValue.results);
        } catch (e) {
            // If not valid JSON, save as string or error? 
            // For now, let's assume simple text is allowed if backend supports it, 
            // but entity said json. Let's wrap it in an object if it fails parsing.
            resultsJson = { text: formValue.results };
        }

        const updateData: Partial<Result> = {
            results: resultsJson,
            observations: formValue.observations,
            status: formValue.status
        };

        if (this.resultId) {
            this.resultsService.update(this.resultId, updateData).subscribe({
                next: (response) => {
                    this.messageService.add({ severity: 'success', summary: 'Éxito', detail: 'Resultado guardado correctamente' });
                    setTimeout(() => this.router.navigate(['/app/results']), 1500);
                },
                error: (error) => {
                    console.error('Error updating result', error);
                    this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo guardar el resultado' });
                    this.loading = false;
                }
            });
        }
    }

    onCancel(): void {
        this.router.navigate(['/app/results']);
    }
}
