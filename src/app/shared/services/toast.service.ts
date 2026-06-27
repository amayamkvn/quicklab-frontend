import { Injectable } from '@angular/core';
import { MessageService } from 'primeng/api';

export type ToastSeverity = 'success' | 'error' | 'warn' | 'info';

export interface ToastOptions {
    summary?: string;
    detail?: string;
    life?: number;
    closable?: boolean;
    sticky?: boolean;
}

@Injectable({
    providedIn: 'root'
})
export class ToastService {
    constructor(private messageService: MessageService) { }

    /**
     * Muestra un toast de éxito
     * @param message Mensaje a mostrar
     * @param summary Título del toast (opcional, por defecto: 'Éxito')
     * @param options Opciones adicionales
     */
    success(message: string, summary: string = 'Éxito', options?: ToastOptions): void {
        this.show('success', message, summary, options);
    }

    /**
     * Muestra un toast de error
     * @param message Mensaje a mostrar
     * @param summary Título del toast (opcional, por defecto: 'Error')
     * @param options Opciones adicionales
     */
    error(message: string, summary: string = 'Error', options?: ToastOptions): void {
        this.show('error', message, summary, options);
    }

    /**
     * Muestra un toast de advertencia
     * @param message Mensaje a mostrar
     * @param summary Título del toast (opcional, por defecto: 'Advertencia')
     * @param options Opciones adicionales
     */
    warn(message: string, summary: string = 'Advertencia', options?: ToastOptions): void {
        this.show('warn', message, summary, options);
    }

    /**
     * Muestra un toast informativo
     * @param message Mensaje a mostrar
     * @param summary Título del toast (opcional, por defecto: 'Información')
     * @param options Opciones adicionales
     */
    info(message: string, summary: string = 'Información', options?: ToastOptions): void {
        this.show('info', message, summary, options);
    }

    /**
     * Método genérico para mostrar toasts
     * @param severity Tipo de toast
     * @param message Mensaje a mostrar
     * @param summary Título del toast
     * @param options Opciones adicionales
     */
    private show(
        severity: ToastSeverity,
        message: string,
        summary: string,
        options?: ToastOptions
    ): void {
        console.log('🔔 ToastService.show() called:', { severity, message, summary, options });
        console.log('📬 MessageService instance:', this.messageService);

        const toastConfig = {
            severity,
            summary: options?.summary || summary,
            detail: options?.detail || message,
            life: options?.life ?? 4000,
            closable: options?.closable ?? true,
            sticky: options?.sticky ?? false
            // key removed to use default channel
        };

        console.log('📤 Sending toast with config:', toastConfig);
        this.messageService.add(toastConfig);
        console.log('✅ Toast sent to MessageService');
    }

    /**
     * Limpia todos los toasts
     */
    clear(): void {
        this.messageService.clear();
    }
}

