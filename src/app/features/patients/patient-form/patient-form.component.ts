import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputTextarea } from 'primeng/inputtextarea';
import { CalendarModule } from 'primeng/calendar';
import { DropdownModule } from 'primeng/dropdown';
import { ToastModule } from 'primeng/toast';
import { PatientsService } from '../../../core/services/patients.service';
import { Gender } from '../../../shared/interfaces';
import { ToastService } from '../../../shared/services/toast.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { DividerModule } from 'primeng/divider';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputMaskModule } from 'primeng/inputmask';
import { TooltipModule } from 'primeng/tooltip';
import { FieldsetModule } from 'primeng/fieldset';

@Component({
    selector: 'app-patient-form',
    standalone: true,
    imports: [
        CommonModule,
        ReactiveFormsModule,
        RouterModule,
        ButtonModule,
        InputTextModule,
        InputTextarea,
        CalendarModule,
        DropdownModule,
        PageHeaderComponent,
        DividerModule,
        IconFieldModule,
        InputIconModule,
        InputMaskModule,
        TooltipModule,
        FieldsetModule
    ],
    templateUrl: './patient-form.component.html',
    styleUrl: './patient-form.component.scss'
})
export class PatientFormComponent implements OnInit {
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
        private route: ActivatedRoute,
        private router: Router,
        public toastService: ToastService // Public para acceso desde el template
    ) {
        this.patientForm = this.fb.group({
            // Campos requeridos según CreatePatientDto
            firstName: ['', [Validators.required, Validators.maxLength(100)]],
            lastName: ['', [Validators.required, Validators.maxLength(100)]],
            documentNumber: ['', [Validators.required, Validators.maxLength(20)]],
            birthDate: [null, [Validators.required]],
            gender: [null, [Validators.required]],
            // Campos opcionales según CreatePatientDto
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
        this.patientId = this.route.snapshot.paramMap.get('id');
        if (this.patientId) {
            this.isEditMode = true;
            this.loadPatient(this.patientId);
        }
    }

    loadPatient(id: string): void {
        this.loading = true;
        this.patientsService.findOne(id).subscribe({
            next: (response) => {
                if (response.success) {
                    const patient = response.data;
                    // Convert date string to Date object for Calendar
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

        // Validar que la fecha de nacimiento esté presente
        if (!formValue.birthDate) {
            this.toastService.error('La fecha de nacimiento es requerida', 'Error de validación');
            this.loading = false;
            return;
        }

        // Preparar los datos según el DTO del backend
        const patientData: any = {
            firstName: formValue.firstName?.trim() || '',
            lastName: formValue.lastName?.trim() || '',
            documentNumber: formValue.documentNumber?.trim() || '',
            birthDate: this.formatDateForBackend(formValue.birthDate),
            gender: formValue.gender,
            // Campos opcionales - solo incluir si tienen valor
            // Limpiar teléfonos: remover guiones y espacios, dejar solo 8 dígitos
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
                    // HTTP 200/201 es éxito, verificar si tiene estructura ApiResponse o es directamente el objeto
                    if (response && (response.success !== false)) {
                        // Si tiene success: true o no tiene la propiedad success (respuesta directa)
                        this.toastService.success('Paciente actualizado correctamente');
                        setTimeout(() => this.router.navigate(['/app/patients']), 1500);
                    } else {
                        // Si tiene success: false explícitamente
                        this.toastService.error(response.message || 'No se pudo actualizar el paciente');
                        this.loading = false;
                    }
                },
                error: (error) => {
                    console.error('Error updating patient', error);
                    const errorMessage = this.getErrorMessage(error);
                    this.toastService.error(errorMessage, 'Error al actualizar');
                    this.loading = false;
                }
            });
        } else {
            this.patientsService.create(patientData).subscribe({
                next: (response) => {
                    // HTTP 201 Created es éxito - verificar estructura de respuesta
                    // El backend puede devolver { success: true, data: ... } o directamente el objeto
                    if (response && (response.success !== false)) {
                        // Si tiene success: true o no tiene la propiedad success (respuesta directa del backend)
                        this.toastService.success('Paciente creado correctamente');
                        setTimeout(() => this.router.navigate(['/app/patients']), 1500);
                    } else {
                        // Si tiene success: false explícitamente
                        this.toastService.error(response.message || 'No se pudo crear el paciente');
                        this.loading = false;
                    }
                },
                error: (error) => {
                    console.error('Error creating patient', error);
                    const errorMessage = this.getErrorMessage(error);
                    this.toastService.error(errorMessage, 'Error al crear');
                    this.loading = false;
                }
            });
        }
    }

    /**
     * Extrae un mensaje de error descriptivo de la respuesta del servidor
     */
    private getErrorMessage(error: any): string {
        if (error.error?.message) {
            // Mensaje del backend
            if (Array.isArray(error.error.message)) {
                return error.error.message.join(', ');
            }
            return error.error.message;
        }

        if (error.error?.error) {
            return error.error.error;
        }

        // Mensajes según el código de estado
        switch (error.status) {
            case 400:
                return 'Los datos proporcionados son inválidos. Por favor verifique la información.';
            case 401:
                return 'No tiene autorización para realizar esta acción.';
            case 403:
                return 'No tiene permisos para realizar esta acción.';
            case 404:
                return 'Recurso no encontrado.';
            case 409:
                return 'Ya existe un paciente con este número de documento.';
            case 422:
                return 'Error de validación. Por favor verifique los datos ingresados.';
            case 500:
                return 'Error del servidor. Por favor intente más tarde.';
            default:
                return 'Ocurrió un error inesperado. Por favor intente nuevamente.';
        }
    }

    /**
     * Formatea la fecha al formato ISO string que espera el backend (IsDateString)
     * El backend espera formato YYYY-MM-DD según @IsDateString()
     */
    private formatDateForBackend(date: Date | string): string {
        if (!date) {
            throw new Error('La fecha de nacimiento es requerida');
        }

        let dateObj: Date;
        if (typeof date === 'string') {
            dateObj = new Date(date);
        } else {
            dateObj = date;
        }

        // Validar que la fecha sea válida
        if (isNaN(dateObj.getTime())) {
            throw new Error('La fecha proporcionada no es válida');
        }

        // Formato ISO: YYYY-MM-DD (formato que espera @IsDateString())
        const year = dateObj.getFullYear();
        const month = String(dateObj.getMonth() + 1).padStart(2, '0');
        const day = String(dateObj.getDate()).padStart(2, '0');

        return `${year}-${month}-${day}`;
    }

    onCancel(): void {
        this.router.navigate(['/app/patients']);
    }

    /**
     * Validador personalizado para email: solo valida si hay valor
     */
    private emailValidator(control: any) {
        if (!control.value || control.value.trim() === '') {
            return null; // Campo vacío es válido (opcional)
        }
        // Validar formato de email solo si hay valor
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(control.value) ? null : { invalidEmail: true };
    }

    /**
     * Validador personalizado para teléfono: debe tener exactamente 8 dígitos (números hondureños)
     */
    private phoneValidator(control: any) {
        if (!control.value || control.value.trim() === '') {
            return null; // Campo vacío es válido (opcional)
        }

        // Remover guiones y espacios para validar solo los dígitos
        const digitsOnly = control.value.replace(/[-\s()]/g, '');

        // Debe tener exactamente 8 dígitos
        if (digitsOnly.length !== 8) {
            return { invalidPhone: true };
        }

        // Debe contener solo números
        const phoneRegex = /^\d{8}$/;
        return phoneRegex.test(digitsOnly) ? null : { invalidPhone: true };
    }

    /**
     * Limpia el número de teléfono removiendo guiones y espacios, dejando solo los 8 dígitos
     */
    private cleanPhoneNumber(phone: string): string {
        if (!phone) return '';
        // Remover guiones, espacios y paréntesis, dejar solo dígitos
        return phone.replace(/[-\s()]/g, '');
    }
}
