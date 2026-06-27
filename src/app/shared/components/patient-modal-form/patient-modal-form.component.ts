import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputTextarea } from 'primeng/inputtextarea';
import { CalendarModule } from 'primeng/calendar';
import { DropdownModule } from 'primeng/dropdown';
import { ToastModule } from 'primeng/toast';
import { PatientsService } from '../../../core/services/patients.service';
import { Gender, Patient } from '../../../shared/interfaces';
import { ToastService } from '../../../shared/services/toast.service';
import { DividerModule } from 'primeng/divider';
import { InputMaskModule } from 'primeng/inputmask';
import { TooltipModule } from 'primeng/tooltip';
import { FieldsetModule } from 'primeng/fieldset';
import { DynamicDialogRef, DynamicDialogConfig } from 'primeng/dynamicdialog';

@Component({
  selector: 'app-patient-modal-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ButtonModule,
    InputTextModule,
    InputTextarea,
    CalendarModule,
    DropdownModule,
    DividerModule,
    InputMaskModule,
    TooltipModule,
    FieldsetModule
  ],
  templateUrl: './patient-modal-form.component.html',
  styleUrls: ['./patient-modal-form.component.scss']
})
export class PatientModalFormComponent implements OnInit {
  patientForm: FormGroup;
  isEditMode: boolean = false;
  patientId: string | null = null;
  loading: boolean = false;

  genders = [
    { label: 'Masculino', value: Gender.MALE },
    { label: 'Femenino', value: Gender.FEMALE },
    { label: 'Otro', value: Gender.OTHER }
  ];

  constructor(
    private fb: FormBuilder,
    private patientsService: PatientsService,
    public toastService: ToastService,
    public ref: DynamicDialogRef,
    public config: DynamicDialogConfig
  ) {
    this.patientForm = this.fb.group({
      firstName: ['', [Validators.required, Validators.maxLength(100)]],
      lastName: ['', [Validators.required, Validators.maxLength(100)]],
      documentNumber: ['', [Validators.required, Validators.maxLength(20)]],
      birthDate: [null, [Validators.required]],
      gender: [null, [Validators.required]],
      phone: ['', [Validators.maxLength(20), this.phoneValidator]],
      email: ['', [Validators.maxLength(150), this.emailValidator]],
      address: [''],
      emergencyContact: ['', [Validators.maxLength(100)]],
      emergencyPhone: ['', [Validators.maxLength(20), this.phoneValidator]],
      allergies: [''],
      medications: ['']
    });
  }

  ngOnInit(): void {
    if (this.config.data?.patientId) {
      this.isEditMode = true;
      this.patientId = this.config.data.patientId;
      this.loadPatient(this.patientId!);
    }
  }

  loadPatient(id: string): void {
    this.loading = true;
    this.patientsService.findOne(id).subscribe({
      next: (response) => {
        if (response.success) {
          const patient = response.data;
          if (patient.birthDate) {
            patient.birthDate = new Date(patient.birthDate);
          }
          this.patientForm.patchValue(patient);
        }
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading patient', error);
        this.toastService.error('No se pudo cargar la información del paciente');
        this.loading = false;
      }
    });
  }

  onSubmit(): void {
    if (this.patientForm.invalid) {
      this.patientForm.markAllAsTouched();
      this.toastService.warn('Por favor complete todos los campos requeridos', 'Formulario incompleto');
      return;
    }

    this.loading = true;
    const formValue = this.patientForm.value;

    if (!formValue.birthDate) {
      this.toastService.error('La fecha de nacimiento es requerida', 'Error de validación');
      this.loading = false;
      return;
    }

    const patientData: any = {
      firstName: formValue.firstName?.trim() || '',
      lastName: formValue.lastName?.trim() || '',
      documentNumber: formValue.documentNumber?.trim() || '',
      birthDate: this.formatDateForBackend(formValue.birthDate),
      gender: formValue.gender,
      ...(formValue.phone?.trim() && { phone: this.cleanPhoneNumber(formValue.phone.trim()) }),
      ...(formValue.email?.trim() && { email: formValue.email.trim() }),
      ...(formValue.address?.trim() && { address: formValue.address.trim() }),
      ...(formValue.emergencyContact?.trim() && { emergencyContact: formValue.emergencyContact.trim() }),
      ...(formValue.emergencyPhone?.trim() && { emergencyPhone: this.cleanPhoneNumber(formValue.emergencyPhone.trim()) }),
      ...(formValue.allergies?.trim() && { allergies: formValue.allergies.trim() }),
      ...(formValue.medications?.trim() && { medications: formValue.medications.trim() }),
    };

    if (this.isEditMode && this.patientId) {
      this.patientsService.update(this.patientId, patientData).subscribe({
        next: (response) => {
          if (response && response.success !== false) {
            this.toastService.success('Paciente actualizado correctamente');
            this.ref.close(true);
          } else {
            this.toastService.error(response.message || 'No se pudo actualizar el paciente');
            this.loading = false;
          }
        },
        error: (error) => {
          this.toastService.error(this.getErrorMessage(error), 'Error al actualizar');
          this.loading = false;
        }
      });
    } else {
      this.patientsService.create(patientData).subscribe({
        next: (response) => {
          if (response && response.success !== false) {
            this.toastService.success('Paciente creado correctamente');
            this.ref.close(true);
          } else {
            this.toastService.error(response.message || 'No se pudo crear el paciente');
            this.loading = false;
          }
        },
        error: (error) => {
          this.toastService.error(this.getErrorMessage(error), 'Error al crear');
          this.loading = false;
        }
      });
    }
  }

  onCancel(): void {
    this.ref.close(false);
  }

  private getErrorMessage(error: any): string {
    if (error.error?.message) {
      if (Array.isArray(error.error.message)) return error.error.message.join(', ');
      return error.error.message;
    }
    if (error.error?.error) return error.error.error;

    switch (error.status) {
      case 400: return 'Los datos proporcionados son inválidos. Por favor verifique la información.';
      case 401: return 'No tiene autorización para realizar esta acción.';
      case 403: return 'No tiene permisos para realizar esta acción.';
      case 404: return 'Recurso no encontrado.';
      case 409: return 'Ya existe un paciente con este número de documento.';
      case 422: return 'Error de validación. Por favor verifique los datos ingresados.';
      case 500: return 'Error del servidor. Por favor intente más tarde.';
      default: return 'Ocurrió un error inesperado. Por favor intente nuevamente.';
    }
  }

  private formatDateForBackend(date: Date | string): string {
    if (!date) throw new Error('La fecha de nacimiento es requerida');
    let dateObj: Date = typeof date === 'string' ? new Date(date) : date;
    if (isNaN(dateObj.getTime())) throw new Error('La fecha proporcionada no es válida');

    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private emailValidator(control: any) {
    if (!control.value || control.value.trim() === '') return null;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(control.value) ? null : { invalidEmail: true };
  }

  private phoneValidator(control: any) {
    if (!control.value || control.value.trim() === '') return null;
    const digitsOnly = control.value.replace(/[-\s()]/g, '');
    if (digitsOnly.length !== 8) return { invalidPhone: true };
    const phoneRegex = /^\d{8}$/;
    return phoneRegex.test(digitsOnly) ? null : { invalidPhone: true };
  }

  private cleanPhoneNumber(phone: string): string {
    if (!phone) return '';
    return phone.replace(/[-\s()]/g, '');
  }
}
