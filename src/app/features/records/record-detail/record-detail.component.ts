import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { TooltipModule } from 'primeng/tooltip';
import { PatientsService } from '../../../core/services/patients.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { Patient, Order, Result } from '../../../shared/interfaces';
import { FormsModule } from '@angular/forms';
import { CalendarModule } from 'primeng/calendar';

@Component({
    selector: 'app-record-detail',
    standalone: true,
    imports: [CommonModule, ToastModule, PageHeaderComponent, FormsModule, CalendarModule, TooltipModule],
    providers: [MessageService],
    templateUrl: './record-detail.component.html',
    styleUrls: ['./record-detail.component.scss']
})
export class RecordDetailComponent implements OnInit {
    patientId: string | null = null;
    patient: Patient | null = null;
    orders: Order[] = [];
    results: Result[] = [];
    loading: boolean = true;
    dateFilter: Date[] | null = null;
    sendingEmailOrderId: string | null = null; // tracks which order is being emailed

    constructor(
        private route: ActivatedRoute,
        private router: Router,
        private patientsService: PatientsService,
        private messageService: MessageService
    ) {}

    ngOnInit(): void {
        this.patientId = this.route.snapshot.paramMap.get('patientId');
        if (this.patientId) {
            this.loadRecordData();
        }
    }

    loadRecordData(): void {
        this.loading = true;
        this.patientsService.getPatientRecord(this.patientId!).subscribe({
            next: (res) => {
                if (res.success) {
                    this.patient = res.data.patient;
                    this.orders = res.data.orders;
                    this.results = res.data.results;
                } else {
                    this.showError('No se pudo cargar el expediente');
                }
                this.loading = false;
            },
            error: () => {
                this.loading = false;
                this.showError('Error al cargar el expediente');
            }
        });
    }

    get patientFullName(): string {
        if (!this.patient) return 'Cargando...';
        return `${this.patient.firstName} ${this.patient.lastName}`;
    }

    get filteredOrders(): Order[] {
        if (!this.dateFilter || !this.dateFilter[0]) {
            return this.orders;
        }
        
        const startDate = new Date(this.dateFilter[0]);
        startDate.setHours(0, 0, 0, 0);
        
        const endDate = this.dateFilter[1] ? new Date(this.dateFilter[1]) : new Date(startDate);
        endDate.setHours(23, 59, 59, 999);

        return this.orders.filter(order => {
            const orderDate = new Date(order.createdAt);
            return orderDate >= startDate && orderDate <= endDate;
        });
    }

    goBack(): void {
        this.router.navigate(['/app/records']);
    }

    printOrder(event: Event, order: Order): void {
        event.preventDefault();
        event.stopPropagation();

        const patient = this.patient!;
        const orderResults = this.getResultsForOrder(order.id);

        const formatDate = (date: Date | string | undefined): string => {
            if (!date) return '—';
            return new Date(date).toLocaleDateString('es-HN', { day: '2-digit', month: 'short', year: 'numeric' });
        };

        const resultRowsHtml = orderResults.length > 0
            ? orderResults.map(r => {
                const value = this.getResultValue(r);
                const unit = this.getResultUnit(r);
                const ref = this.getResultReference(r);
                const obs = r.observations || '—';
                return `
                <div style="display:grid; grid-template-columns: 2.5fr 1.5fr 1.2fr 1.5fr 2.5fr; gap:1rem; padding:1rem 0.5rem; border-bottom:1px solid #e8eff3; align-items:start;">
                    <div style="font-weight:500; color:#2a3439;">${r.examType?.name ?? '—'}</div>
                    <div style="text-align:right; font-family:'Manrope',sans-serif; font-weight:700; color:#2a3439; font-size:1.1rem;">${value}</div>
                    <div style="color:#566166; font-size:0.875rem;">${unit}</div>
                    <div style="color:#566166; font-size:0.875rem;">${ref || '—'}</div>
                    <div style="color:#566166; font-size:0.8rem; font-style:${r.observations ? 'normal' : 'italic'}">${obs}</div>
                </div>`;
            }).join('')
            : `<p style="color:#566166; font-style:italic; padding:1rem 0;">No hay resultados registrados para esta orden.</p>`;

        const html = `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="utf-8"/>
    <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
    <title>Reporte de Resultados - ${order.orderNumber}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com"/>
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Manrope:wght@400;500;700;800&display=swap" rel="stylesheet"/>
    <style>
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body {
            font-family: 'Inter', sans-serif;
            color: #2a3439;
            background: #f7f9fb;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
        }
        @page {
            size: auto;
            margin: 14mm 14mm 14mm 14mm;
        }
        @media print {
            body { background: white !important; }
            .no-print { display: none !important; }
            .page { box-shadow: none !important; margin: 0 auto; }
        }
        .page {
            background: #ffffff;
            max-width: 900px;
            margin: 2rem auto;
            padding: 3.5rem;
            box-shadow: 0 20px 40px rgba(42,52,57,0.08);
            border-radius: 0.5rem;
            display: flex;
            flex-direction: column;
            gap: 2.5rem;
            position: relative;
            overflow: hidden;
        }
        .accent-band {
            position: absolute;
            top: 0; left: 0;
            width: 100%; height: 6px;
            background: linear-gradient(to right, #316190, #235583);
        }
        .header { display: flex; justify-content: space-between; align-items: flex-start; }
        .lab-name { font-family:'Manrope',sans-serif; font-weight:800; color:#316190; font-size:1.125rem; margin-bottom:0.25rem; }
        .lab-meta { font-size:0.8rem; color:#566166; line-height:1.7; text-align:right; }
        .doc-title { font-family:'Manrope',sans-serif; font-weight:800; font-size:1.75rem; text-transform:uppercase; letter-spacing:-0.02em; border-bottom:1px solid rgba(169,180,185,0.2); padding-bottom:1.25rem; }
        .info-grid { display:grid; grid-template-columns:1fr 1fr; gap:1.25rem; }
        .info-card { background:#f0f4f7; border-radius:0.5rem; padding:1.25rem; }
        .info-card-title { font-size:0.65rem; font-weight:700; text-transform:uppercase; letter-spacing:0.1em; color:#566166; margin-bottom:0.875rem; }
        .info-fields { display:grid; grid-template-columns:1fr 1fr; gap:1rem 0.5rem; }
        .info-field-label { display:block; font-size:0.7rem; color:#566166; margin-bottom:0.2rem; }
        .info-field-value { font-weight:600; color:#2a3439; font-size:0.9rem; }
        .info-field-value.primary { font-family:'Manrope',sans-serif; font-weight:800; color:#316190; font-size:1rem; }
        .results-title { font-family:'Manrope',sans-serif; font-weight:700; font-size:1.1rem; color:#316190; margin-bottom:1rem; }
        .results-header {
            display:grid; grid-template-columns:3fr 1.5fr 1.5fr 2fr 1.5fr; gap:1rem;
            padding:0 0.5rem 0.75rem; border-bottom:1px solid rgba(169,180,185,0.2);
            font-size:0.7rem; font-weight:700; text-transform:uppercase; letter-spacing:0.07em; color:#566166;
        }
        .observations-box { background:#fffbeb; border-left:3px solid #f59e0b; border-radius:0 0.5rem 0.5rem 0; padding:0.75rem 1rem; font-size:0.875rem; color:#78350f; margin-top:1rem; }
        .spacer { flex-grow:1; min-height:60px; }
        .signatures { display:flex; justify-content:space-around; padding-top:1.5rem; border-top:1px solid rgba(169,180,185,0.2); gap:2rem; }
        .signature-block { display:flex; flex-direction:column; align-items:center; text-align:center; width:220px; }
        .signature-line { width:100%; height:1px; background:#566166; margin-bottom:0.75rem; }
        .signature-name { font-family:'Manrope',sans-serif; font-weight:700; color:#2a3439; font-size:0.9rem; }
        .signature-role { font-size:0.7rem; color:#566166; margin-top:0.2rem; }
        .footer { border-top:1px solid rgba(169,180,185,0.1); padding-top:1.25rem; display:flex; justify-content:space-between; align-items:flex-start; gap:1rem; }
        .footer-disclaimer { font-size:0.65rem; color:#566166; max-width:600px; line-height:1.7; }
        .footer-copy { font-size:0.65rem; font-weight:600; text-transform:uppercase; letter-spacing:0.1em; color:#a9b4b9; white-space:nowrap; }
        .btn-print { display:inline-flex; align-items:center; gap:0.5rem; background:#316190; color:white; border:none; border-radius:0.5rem; padding:0.65rem 1.5rem; font-size:0.875rem; font-weight:600; cursor:pointer; margin-bottom:1.5rem; }
    </style>
</head>
<body>
    <div style="text-align:center; padding:1.5rem 0 0;" class="no-print">
        <button class="btn-print" onclick="window.print()">🖨️ Imprimir / Guardar PDF</button>
    </div>
    <div class="page">
        <div class="accent-band"></div>

        <!-- Header -->
        <header class="header">
            <div>
                <img src="${window.location.origin}/assets/images/logo_v1.jpg"
                     alt="Logo Laboratorio Clínico"
                     style="height:70px; width:auto; object-fit:contain; mix-blend-multiply;" />
            </div>
            <div class="lab-meta">
                <div class="lab-name">Laboratorio Clínico Martínez Ruiz</div>
                <div>El Paraíso, El Paraíso, Honduras</div>
                <div>Tel: 9992-9992 | RTN: 07061999130660</div>
            </div>
        </header>

        <!-- Document Title -->
        <h1 class="doc-title">Reporte de Resultados</h1>

        <!-- Patient & Order Info -->
        <div class="info-grid">
            <div class="info-card">
                <div class="info-card-title">Información del Paciente</div>
                <div class="info-fields">
                    <div>
                        <span class="info-field-label">Nombre Completo</span>
                        <span class="info-field-value" style="font-family:'Manrope',sans-serif; font-size:1rem; font-weight:800;">${patient.firstName} ${patient.lastName}</span>
                    </div>
                    <div>
                        <span class="info-field-label">Documento de Identidad</span>
                        <span class="info-field-value">${patient.documentNumber}</span>
                    </div>
                    <div>
                        <span class="info-field-label">Edad</span>
                        <span class="info-field-value">${patient.age ?? '—'} años</span>
                    </div>
                    <div>
                        <span class="info-field-label">Género</span>
                        <span class="info-field-value">${this.getGenderLabel(patient.gender)}</span>
                    </div>
                </div>
            </div>
            <div class="info-card">
                <div class="info-card-title">Detalles de la Orden</div>
                <div class="info-fields">
                    <div>
                        <span class="info-field-label">Número de Orden</span>
                        <span class="info-field-value primary">#${order.orderNumber}</span>
                    </div>
                    <div>
                        <span class="info-field-label">Fecha de Emisión</span>
                        <span class="info-field-value">${formatDate(order.createdAt)}</span>
                    </div>
                    ${order.completedAt ? `<div>
                        <span class="info-field-label">Fecha de Completado</span>
                        <span class="info-field-value">${formatDate(order.completedAt)}</span>
                    </div>` : ''}
                    ${order.createdBy ? `<div>
                        <span class="info-field-label">Médico</span>
                        <span class="info-field-value">${order.createdBy.firstName} ${order.createdBy.lastName}</span>
                    </div>` : ''}
                </div>
            </div>
        </div>

        <!-- Results Table -->
        <section>
            <div class="results-title">Resultados de Exámenes</div>
            <div>
                <div class="results-header" style="grid-template-columns: 2.5fr 1.5fr 1.2fr 1.5fr 2.5fr;">
                    <div>Examen</div>
                    <div style="text-align:right;">Resultado</div>
                    <div>Unidades</div>
                    <div>Valores Ref.</div>
                    <div>Observaciones</div>
                </div>
                ${resultRowsHtml}
            </div>
            ${order.observations ? `<div class="observations-box"><strong>Observaciones:</strong> ${order.observations}</div>` : ''}
        </section>

        <div class="spacer"></div>

        <!-- Signatures -->
        <section class="signatures">
            <div class="signature-block">
                <div class="signature-line"></div>
                <div class="signature-name">Director Clínico</div>
                <div class="signature-role">Laboratorio Clínico Martínez Ruiz</div>
            </div>
            <div class="signature-block" style="opacity:0.45;">
                <div class="signature-line" style="border-top:1px dashed #566166; background:transparent;"></div>
                <div class="signature-name">Sello del Laboratorio</div>
            </div>
        </section>

        <!-- Footer -->
        <footer class="footer">
            <p class="footer-disclaimer">
                <strong>Aviso de Confidencialidad:</strong> Este documento y la información que contiene son estrictamente confidenciales y están dirigidos únicamente al paciente y su médico tratante. La interpretación de estos resultados debe ser realizada por un profesional médico calificado.
            </p>
            <p class="footer-copy">© ${new Date().getFullYear()} Laboratorio Clínico</p>
        </footer>
    </div>
</body>
</html>`;

        // Inject into a hidden iframe and print directly — no new window
        let iframe = document.getElementById('print-frame') as HTMLIFrameElement;
        if (iframe) {
            iframe.parentNode?.removeChild(iframe);
        }
        iframe = document.createElement('iframe');
        iframe.id = 'print-frame';
        iframe.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:1px;height:1px;border:none;';
        document.body.appendChild(iframe);

        const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
        if (iframeDoc) {
            iframeDoc.open();
            iframeDoc.write(html);
            iframeDoc.close();

            // Wait for fonts/styles to load then print
            iframe.onload = () => {
                setTimeout(() => {
                    iframe.contentWindow?.focus();
                    iframe.contentWindow?.print();
                }, 500);
            };
        }
    }


    getResultsForOrder(orderId: string): Result[] {
        return this.results.filter(r => r.orderId === orderId);
    }

    getOrderTitle(order: Order): string {
        if (order.orderExams && order.orderExams.length > 0) {
            const names = order.orderExams
                .map(e => e.examType?.name)
                .filter(Boolean);
            if (names.length === 1) return names[0] as string;
            if (names.length > 1) return `${names[0]} + ${names.length - 1} más`;
        }
        return order.orderNumber;
    }

    getGenderLabel(gender: string): string {
        return gender === 'male' ? 'Masculino' : gender === 'female' ? 'Femenino' : 'Otro';
    }

    isResultCompleted(result: Result): boolean {
        return result.status === 'completed' || result.status === 'delivered';
    }

    getResultValue(result: Result): string {
        if (!result.results) return '—';
        if (typeof result.results === 'string') return result.results;
        if (typeof result.results === 'number') return String(result.results);
        if (typeof result.results === 'object') {
            return result.results['value'] ?? result.results['valor'] ?? result.results['resultado'] ?? '—';
        }
        return String(result.results);
    }

    getResultUnit(result: Result): string {
        if (result.results && typeof result.results === 'object') {
            const resUnit = result.results['unit'] ?? result.results['unidad'];
            if (resUnit) return resUnit;
        }
        return result.examType?.unit ?? '';
    }

    getResultReference(result: Result): string {
        return result.examType?.normalValues ?? '';
    }

    sendResultsByEmail(event: Event, order: Order): void {
        event.preventDefault();
        event.stopPropagation();

        const email = (this.patient as any)?.email;
        if (!email) {
            this.messageService.add({
                severity: 'warn',
                summary: 'Sin correo registrado',
                detail: 'Este paciente no tiene un correo electrónico registrado en su perfil.',
                life: 5000
            });
            return;
        }

        const orderResults = this.getResultsForOrder(order.id);
        if (orderResults.length === 0) {
            this.messageService.add({
                severity: 'warn',
                summary: 'Sin resultados',
                detail: 'Esta orden no tiene resultados registrados para enviar.',
                life: 4000
            });
            return;
        }

        this.sendingEmailOrderId = order.id;

        const formatDate = (date: Date | string | undefined): string => {
            if (!date) return '—';
            return new Date(date).toLocaleDateString('es-HN', { day: '2-digit', month: 'short', year: 'numeric' });
        };

        const payload = {
            patientName: `${this.patient!.firstName} ${this.patient!.lastName}`,
            patientEmail: email,
            orderNumber: order.orderNumber,
            orderDate: formatDate(order.createdAt),
            results: orderResults.map(r => ({
                examName: r.examType?.name ?? '—',
                value: this.getResultValue(r),
                unit: this.getResultUnit(r),
                reference: this.getResultReference(r),
                observations: r.observations || undefined,
            })),
        };

        this.patientsService.sendResultsByEmail(this.patientId!, order.id, payload).subscribe({
            next: (res) => {
                this.sendingEmailOrderId = null;
                if (res.success) {
                    this.messageService.add({
                        severity: 'success',
                        summary: '¡Correo enviado!',
                        detail: res.message || `Resultados enviados a ${email}`,
                        life: 5000
                    });
                } else {
                    this.messageService.add({
                        severity: 'error',
                        summary: 'Error al enviar',
                        detail: res.message || 'No se pudo enviar el correo.',
                        life: 5000
                    });
                }
            },
            error: () => {
                this.sendingEmailOrderId = null;
                this.messageService.add({
                    severity: 'error',
                    summary: 'Error',
                    detail: 'No se pudo conectar con el servidor para enviar el correo.',
                    life: 5000
                });
            }
        });
    }

    private showError(detail: string): void {
        this.messageService.add({ severity: 'error', summary: 'Error', detail });
    }
}
