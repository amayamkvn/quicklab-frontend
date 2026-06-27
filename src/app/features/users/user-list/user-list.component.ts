import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, NavigationStart } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService, MessageService } from 'primeng/api';
import { debounceTime, distinctUntilChanged, Subject, Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { DataTableComponent } from '../../../shared/components/data-table/data-table.component';
import { TableColumn, TableAction } from '../../../shared/interfaces';
import { DialogService, DynamicDialogRef } from 'primeng/dynamicdialog';
import { UserModalFormComponent } from '../../../shared/components/user-modal-form/user-modal-form.component';
import { ToastModule } from 'primeng/toast';
import { UsersService } from '../../../core/services/users.service';
import { User } from '../../../shared/interfaces';
import { InputTextModule } from 'primeng/inputtext';

@Component({
    selector: 'app-user-list',
    standalone: true,
    imports: [
        CommonModule,
        RouterModule,
        FormsModule,
        ButtonModule,
        ConfirmDialogModule,
        ToastModule,
        PageHeaderComponent,
        DataTableComponent,
        InputTextModule
    ],
    providers: [ConfirmationService, MessageService, DialogService],
    templateUrl: './user-list.component.html'
})
export class UserListComponent implements OnInit, OnDestroy {
    users: User[] = [];
    loading: boolean = true;
    totalRecords: number = 0;
    pageSize: number = 10;
    currentPage: number = 1;
    searchQuery: string = '';
    cols: TableColumn[] = [];
    actions: TableAction[] = [];

    private searchSubject = new Subject<string>();
    private dialogRef: DynamicDialogRef | undefined;
    private routerSub: Subscription | undefined;

    constructor(
        private usersService: UsersService,
        private router: Router,
        private confirmationService: ConfirmationService,
        private messageService: MessageService,
        private dialogService: DialogService
    ) {
        this.searchSubject.pipe(
            debounceTime(500),
            distinctUntilChanged()
        ).subscribe(query => {
            this.searchQuery = query;
            this.currentPage = 1;
            this.loadUsers();
        });

        // Close dialog if user navigates away
        this.routerSub = this.router.events.pipe(
            filter(event => event instanceof NavigationStart)
        ).subscribe(() => {
            this.dialogRef?.close();
        });
    }

    ngOnInit(): void {
        this.setupTable();
        this.loadUsers();
    }

    ngOnDestroy(): void {
        this.routerSub?.unsubscribe();
        this.dialogRef?.close();
    }

    setupTable(): void {
        this.cols = [
            { field: 'fullName', header: 'Nombre', sortable: false },
            { field: 'email', header: 'Email', sortable: true },
            { field: 'roleLabel', header: 'Rol', sortable: false },
            { field: 'phone', header: 'Teléfono', sortable: false },
            { field: 'isActive', header: 'Estado', type: 'boolean', sortable: true, align: 'center' },
            { field: 'actions', header: 'Acciones', type: 'actions', width: '150px', align: 'center' }
        ];

        this.actions = [
            { action: 'edit', icon: 'pi pi-pencil', class: 'p-button-warning', tooltip: 'Editar' },
            { action: 'delete', icon: 'pi pi-trash', class: 'p-button-danger', tooltip: 'Eliminar' }
        ];
    }

    loadUsers(): void {
        this.loading = true;
        this.usersService.findAll(this.currentPage, this.pageSize, this.searchQuery)
            .subscribe({
                next: (response) => {
                    if (response.success) {
                        this.users = response.data.map(u => ({
                            ...u,
                            fullName: `${u.firstName} ${u.lastName}`,
                            roleLabel: this.getRoleLabel(u)
                        }));
                        this.totalRecords = this.users.length; // Use actual length
                    }
                    this.loading = false;
                },
                error: (error) => {
                    console.error('Error loading users', error);
                    this.loading = false;
                    this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar los usuarios' });
                }
            });
    }

    onPageChange(event: any): void {
        this.currentPage = (event.first / event.rows) + 1;
        this.pageSize = event.rows;
        this.loadUsers();
    }

    onGlobalFilter(query: string): void {
        this.searchSubject.next(query);
    }

    onTableAction(event: { action: string, data: any }): void {
        switch (event.action) {
            case 'edit':
                this.editUser(event.data);
                break;
            case 'delete':
                this.deleteUser(event.data);
                break;
        }
    }

    createUser(): void {
        this.dialogRef = this.dialogService.open(UserModalFormComponent, {
            header: 'Formulario de Usuario',
            width: '600px',
            contentStyle: { overflow: 'auto' },
            breakpoints: { '960px': '75vw', '640px': '90vw' },
            baseZIndex: 10000,
            closable: true,
            dismissableMask: true,
            data: { userId: null }
        });

        this.dialogRef.onClose.subscribe((result) => {
            if (result) {
                this.loadUsers();
            }
        });
    }

    editUser(user: User): void {
        this.dialogRef = this.dialogService.open(UserModalFormComponent, {
            header: 'Editar Usuario',
            width: '600px',
            contentStyle: { overflow: 'auto' },
            breakpoints: { '960px': '75vw', '640px': '90vw' },
            baseZIndex: 10000,
            closable: true,
            dismissableMask: true,
            data: { userId: user.id }
        });

        this.dialogRef.onClose.subscribe((result) => {
            if (result) {
                this.loadUsers();
            }
        });
    }

    deleteUser(user: User): void {
        this.confirmationService.confirm({
            message: `¿Está seguro de eliminar al usuario ${user.firstName} ${user.lastName}?`,
            header: 'Confirmar Eliminación',
            icon: 'pi pi-exclamation-triangle',
            accept: () => {
                this.usersService.remove(user.id).subscribe({
                    next: () => {
                        this.messageService.add({ severity: 'success', summary: 'Éxito', detail: 'Usuario eliminado correctamente' });
                        this.loadUsers();
                    },
                    error: () => {
                        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo eliminar el usuario' });
                    }
                });
            }
        });
    }

    getRoleLabel(user: User): string {
        const roleMap: Record<string, string> = {
            'admin': 'Administrador',
            'doctor': 'Doctor / Técnico',
            'recepcionista': 'Recepcionista',
        };
        const roleName = user.roleEntity?.name || '';
        return roleMap[roleName] || roleName || 'Desconocido';
    }
}
