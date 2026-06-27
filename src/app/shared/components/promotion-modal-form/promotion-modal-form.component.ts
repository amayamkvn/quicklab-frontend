import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputTextarea } from 'primeng/inputtextarea';
import { InputNumberModule } from 'primeng/inputnumber';
import { DropdownModule } from 'primeng/dropdown';
import { DynamicDialogRef, DynamicDialogConfig } from 'primeng/dynamicdialog';
import { PromotionsService } from '../../../core/services/promotions.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-promotion-modal-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ButtonModule,
    InputTextModule,
    InputTextarea,
    InputNumberModule,
    DropdownModule
  ],
  templateUrl: './promotion-modal-form.component.html',
  styleUrls: ['./promotion-modal-form.component.scss']
})
export class PromotionModalFormComponent implements OnInit {
  promotionForm: FormGroup;
  isEditMode: boolean = false;
  promotionId: string | null = null;
  loading: boolean = false;

  typeOptions = [
    { label: 'Porcentaje (%)', value: 'porcentaje' },
    { label: 'Monto fijo (L)', value: 'fijo' }
  ];

  statusOptions = [
    { label: 'Activo', value: true },
    { label: 'Inactivo', value: false }
  ];

  constructor(
    private fb: FormBuilder,
    private promotionsService: PromotionsService,
    private toastService: ToastService,
    public ref: DynamicDialogRef,
    public config: DynamicDialogConfig
  ) {
    this.promotionForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      description: [''],
      type: ['porcentaje', Validators.required],
      discountPercentage: [null],
      discountAmount: [null],
      isActive: [true]
    });
  }

  ngOnInit(): void {
    // React to type changes to toggle validators
    this.promotionForm.get('type')!.valueChanges.subscribe(type => {
      this.updateDiscountValidators(type);
    });
    this.updateDiscountValidators('porcentaje');

    if (this.config.data?.promotionId) {
      this.isEditMode = true;
      this.promotionId = this.config.data.promotionId;
      this.loadPromotionData();
    }
  }

  updateDiscountValidators(type: string): void {
    const percentCtrl = this.promotionForm.get('discountPercentage')!;
    const amountCtrl = this.promotionForm.get('discountAmount')!;

    if (type === 'porcentaje') {
      percentCtrl.setValidators([Validators.required, Validators.min(0), Validators.max(100)]);
      amountCtrl.clearValidators();
      amountCtrl.setValue(null);
    } else {
      amountCtrl.setValidators([Validators.required, Validators.min(0)]);
      percentCtrl.clearValidators();
      percentCtrl.setValue(null);
    }
    percentCtrl.updateValueAndValidity({ emitEvent: false });
    amountCtrl.updateValueAndValidity({ emitEvent: false });
  }

  get selectedType(): string {
    return this.promotionForm.get('type')?.value;
  }

  loadPromotionData(): void {
    this.loading = true;
    this.promotionsService.findOne(this.promotionId!).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          const p = response.data;
          this.promotionForm.patchValue({
            name: p.name,
            description: p.description,
            type: p.type,
            discountPercentage: p.discountPercentage,
            discountAmount: p.discountAmount,
            isActive: p.isActive
          });
          this.updateDiscountValidators(p.type);
        }
        this.loading = false;
      },
      error: () => {
        this.toastService.error('Error', 'No se pudo cargar la información del descuento');
        this.loading = false;
        this.ref.close();
      }
    });
  }

  onSubmit(): void {
    if (this.promotionForm.invalid) {
      this.promotionForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    const formValue = this.promotionForm.value;

    // Send only the relevant discount field
    const payload: any = {
      name: formValue.name,
      description: formValue.description || null,
      type: formValue.type,
      isActive: formValue.isActive
    };
    if (formValue.type === 'porcentaje') {
      payload.discountPercentage = formValue.discountPercentage;
      payload.discountAmount = 0;
    } else {
      payload.discountAmount = formValue.discountAmount;
      payload.discountPercentage = 0;
    }

    if (this.isEditMode && this.promotionId) {
      this.promotionsService.update(this.promotionId, payload).subscribe({
        next: (response) => {
          this.toastService.success('Descuento actualizado correctamente', 'Éxito');
          this.ref.close(response.data);
        },
        error: (err) => {
          const msg = err?.error?.message || 'No se pudo actualizar el descuento';
          this.toastService.error(msg, 'Error');
          this.loading = false;
        }
      });
    } else {
      this.promotionsService.create(payload).subscribe({
        next: (response) => {
          this.toastService.success('Descuento creado correctamente', 'Éxito');
          this.ref.close(response.data);
        },
        error: (err) => {
          const msg = err?.error?.message || 'No se pudo crear el descuento';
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
