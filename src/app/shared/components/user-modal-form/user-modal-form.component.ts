import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { DropdownModule } from 'primeng/dropdown';
import { CheckboxModule } from 'primeng/checkbox';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { DynamicDialogRef, DynamicDialogConfig } from 'primeng/dynamicdialog';
import { UsersService } from '../../../core/services/users.service';
import { RolesService } from '../../../core/services/roles.service';

@Component({
  selector: 'app-user-modal-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ButtonModule,
    InputTextModule,
    PasswordModule,
    DropdownModule,
    CheckboxModule,
    ToastModule
  ],
  providers: [MessageService],
  templateUrl: './user-modal-form.component.html',
  styleUrls: ['./user-modal-form.component.scss']
})
export class UserModalFormComponent implements OnInit {
  userForm: FormGroup;
  isEditMode: boolean = false;
  userId: string | null = null;
  loading: boolean = false;

  roles: any[] = [];

  constructor(
    private fb: FormBuilder,
    private usersService: UsersService,
    private rolesService: RolesService,
    private messageService: MessageService,
    public ref: DynamicDialogRef,
    public config: DynamicDialogConfig
  ) {
    this.userForm = this.fb.group({
      firstName: ['', [Validators.required, Validators.maxLength(100)]],
      lastName: ['', [Validators.required, Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
      password: [''],
      roleId: [null, [Validators.required]],
      phone: ['', [Validators.maxLength(20)]],
      licenseNumber: ['', [Validators.maxLength(100)]],
      isActive: [true]
    });
  }

  ngOnInit(): void {
    this.loadRoles();
    
    // Determine edit mode from config data
    this.userId = this.config.data?.userId;
    
    if (this.userId) {
      this.isEditMode = true;
      this.loadUser(this.userId);
    } else {
      this.userForm.get('password')?.setValidators([Validators.required, Validators.minLength(6)]);
    }
  }

  loadRoles(): void {
    this.rolesService.findActive().subscribe({
      next: (response) => {
        if (response.success) {
          const roleMap: Record<string, string> = {
            'admin': 'Administrador',
            'doctor': 'Doctor / Técnico',
            'recepcionista': 'Recepcionista',
          };
          this.roles = response.data.map(r => ({
            label: roleMap[r.name] || r.name,
            value: r.id
          }));
        }
      },
      error: (error) => console.error('Error loading roles', error)
    });
  }

  loadUser(id: string): void {
    this.loading = true;
    this.usersService.findOne(id).subscribe({
      next: (response) => {
        if (response.success) {
          const user = response.data;
          this.userForm.patchValue(user);
          this.userForm.get('password')?.clearValidators();
          this.userForm.get('password')?.updateValueAndValidity();
        }
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading user', error);
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo cargar la información del usuario' });
        this.loading = false;
      }
    });
  }

  onSubmit(): void {
    if (this.userForm.invalid) {
      this.userForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    const userData = this.userForm.value;

    if (this.isEditMode && !userData.password) {
      delete userData.password;
    }

    if (this.isEditMode && this.userId) {
      this.usersService.update(this.userId, userData).subscribe({
        next: () => {
          this.messageService.add({ severity: 'success', summary: 'Éxito', detail: 'Usuario actualizado correctamente' });
          setTimeout(() => this.ref.close(true), 1000); // Close and trigger reload
        },
        error: (error) => {
          console.error('Error updating user', error);
          this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo actualizar el usuario' });
          this.loading = false;
        }
      });
    } else {
      this.usersService.create(userData).subscribe({
        next: () => {
          this.messageService.add({ severity: 'success', summary: 'Éxito', detail: 'Usuario creado correctamente' });
          setTimeout(() => this.ref.close(true), 1000); // Close and trigger reload
        },
        error: (error) => {
          console.error('Error creating user', error);
          this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo crear el usuario' });
          this.loading = false;
        }
      });
    }
  }

  onCancel(): void {
    this.ref.close(false); // Close without triggering reload
  }
}
