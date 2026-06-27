import { Injectable } from '@angular/core';

export interface InvoicePrintData {
  invoiceNumber: string;
  createdAt: Date | string;
  patient: {
    firstName: string;
    lastName: string;
    documentNumber: string;
  };
  order: {
    orderNumber: string;
    status: string;
    orderExams: {
      examType?: { code?: string; name?: string; description?: string };
      price: number;
    }[];
  };
  subtotal: number;
  discountAmount: number;
  total: number;
  amountPaid: number;
  paymentStatus: 'paid' | 'partial' | 'unpaid';
}

@Injectable({ providedIn: 'root' })
export class InvoicePrintService {

  private formatDate(date: Date | string): string {
    const d = new Date(date);
    const months = [
      'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
      'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
    ];
    return `${d.getDate()} de ${months[d.getMonth()]}, ${d.getFullYear()}`;
  }

  private formatDateTime(date: Date | string): string {
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const hours = d.getHours();
    const mins = String(d.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const hr12 = hours % 12 || 12;
    return `${day}-${month}-${year} ${String(hr12).padStart(2, '0')}:${mins} ${ampm}`;
  }

  private formatMoney(n: number): string {
    return `L ${Number(n).toLocaleString('es-HN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  private mapOrderStatus(status: string): string {
    const map: Record<string, string> = {
      pending: 'Pendiente',
      in_progress: 'En Proceso',
      completed: 'Completado',
      cancelled: 'Cancelado',
    };
    return map[status] || status;
  }

  private buildExamRows(exams: InvoicePrintData['order']['orderExams']): string {
    if (!exams || exams.length === 0) {
      return `<tr><td colspan="3" class="py-6 text-center text-on-surface-variant">Sin exámenes registrados</td></tr>`;
    }
    return exams.map(oe => `
      <tr>
        <td class="py-6 font-medium text-primary">${oe.examType?.code || '—'}</td>
        <td class="py-6">
          <p class="font-bold text-on-background">${oe.examType?.name || '—'}</p>
          ${oe.examType?.description ? `<p class="text-xs text-on-surface-variant mt-0.5">${oe.examType.description}</p>` : ''}
        </td>
        <td class="py-6 text-right font-headline font-bold text-on-background">${this.formatMoney(oe.price)}</td>
      </tr>`
    ).join('');
  }

  private buildStatusBadge(status: 'paid' | 'partial' | 'unpaid'): string {
    if (status === 'paid') {
      return `<div class="inline-flex items-center px-4 py-2 rounded-md border-2 border-tertiary text-tertiary font-headline font-extrabold text-sm tracking-widest uppercase">
        PAGADO COMPLETAMENTE
      </div>`;
    }
    return `<div class="inline-flex items-center px-4 py-2 rounded-md border-2 border-error-container text-error font-headline font-extrabold text-sm tracking-widest uppercase">
      PAGO PARCIAL
    </div>`;
  }

  private buildPendingSection(data: InvoicePrintData): string {
    const remaining = Math.max(0, data.total - data.amountPaid);
    if (data.paymentStatus === 'paid') {
      return `
        <div class="flex justify-between items-center p-4 bg-tertiary text-on-tertiary rounded-lg">
          <span class="font-headline font-bold">Total Pagado</span>
          <span class="font-headline font-extrabold text-2xl">${this.formatMoney(data.amountPaid)}</span>
        </div>`;
    }
    return `
      <div class="flex justify-between items-center text-primary">
        <span class="text-sm font-medium">Monto Pagado</span>
        <span class="font-bold">${this.formatMoney(data.amountPaid)}</span>
      </div>
      <div class="h-px bg-primary/10 my-2"></div>
      <div class="flex justify-between items-center p-4 bg-primary text-on-primary rounded-lg">
        <span class="font-headline font-bold">Saldo Pendiente</span>
        <span class="font-headline font-extrabold text-2xl">${this.formatMoney(remaining)}</span>
      </div>`;
  }

  private buildObservations(status: 'paid' | 'partial' | 'unpaid'): string {
    if (status === 'paid') {
      return 'Pago completado. Los resultados estarán disponibles en 24-48 horas. Puede retirarlos con este comprobante.';
    }
    return 'El saldo pendiente debe cancelarse al momento de retirar los resultados. Los resultados estarán disponibles en un plazo de 24-48 horas a través de nuestro portal digital.';
  }

  generateHtml(data: InvoicePrintData): string {
    const now = new Date();
    return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8"/>
  <meta content="width=device-width, initial-scale=1.0" name="viewport"/>
  <title>Comprobante ${data.invoiceNumber} - Laboratorio Clínico</title>
  <script src="https://cdn.tailwindcss.com?plugins=forms,container-queries"></script>
  <link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;600;700;800&family=Inter:wght@400;500;600&family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet"/>
  <script>
    tailwind.config = {
      darkMode: "class",
      theme: {
        extend: {
          colors: {
            "secondary":"#466370","surface-container-low":"#f0f4f7","on-error":"#fff7f6",
            "primary-dim":"#235583","surface-container-highest":"#d9e4ea",
            "primary-fixed":"#d0e4ff","tertiary":"#006b61","outline-variant":"#a9b4b9",
            "on-error-container":"#752121","on-primary-fixed":"#02426e",
            "error-container":"#fe8983","surface-container-lowest":"#ffffff",
            "surface-bright":"#f7f9fb","background":"#ffffff","on-surface-variant":"#566166",
            "primary":"#316190","on-background":"#2a3439","error":"#9f403d",
            "on-primary":"#f5f8ff","surface":"#ffffff","surface-container":"#e8eff3",
            "surface-dim":"#cfdce3","tertiary-container":"#85f6e5",
            "primary-container":"#d0e4ff","surface-tint":"#316190","outline":"#717c82",
            "secondary-dim":"#3a5764","surface-container-high":"#e1e9ee",
            "on-secondary-container":"#395663","on-primary-container":"#225482",
            "on-secondary":"#f3faff","secondary-container":"#c9e7f7",
            "surface-variant":"#d9e4ea","on-surface":"#2a3439",
            "inverse-surface":"#0b0f10","on-tertiary":"#e2fff9","on-tertiary-fixed":"#004841"
          },
          borderRadius: { "DEFAULT":"0.125rem","lg":"0.25rem","xl":"0.5rem","full":"0.75rem" },
          fontFamily: { "headline":["Manrope"],"body":["Inter"],"label":["Inter"] }
        }
      }
    };
  </script>
  <style>
    @page { size: A4; margin: 0; }
    body { background-color: white; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .print-container { width: 210mm; min-height: 297mm; margin: auto; background: white; }
    @media print {
      .no-print { display: none !important; }
      .print-container { box-shadow: none !important; margin: 0 !important; padding: 20mm !important; width: 100% !important; }
    }
    .material-symbols-outlined { font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24; }
  </style>
</head>
<body class="font-body text-on-surface antialiased">

<div class="print-container p-12 md:p-16 flex flex-col">

  <!-- Header -->
  <header class="flex justify-between items-start gap-8 mb-12">
    <div class="flex items-start gap-6">
      <div class="w-20 h-20 bg-white border border-surface-container rounded-lg flex items-center justify-center overflow-hidden">
        <img alt="Logo Laboratorio Clínico Martínez Ruiz" class="w-16 h-16 object-contain" src="/assets/images/logo_v2.png" />
      </div>
      <div>
        <h1 class="font-headline font-extrabold text-2xl tracking-tight text-on-background">Laboratorio Clínico</h1>
        <p class="text-on-surface-variant text-sm mt-1">El Paraíso, El Paraíso, Honduras</p>
        <div class="flex flex-col gap-1 mt-2 text-sm text-on-surface-variant font-medium">
          <span>📞 Tel: 9992-9992</span>
          <span>🪪 RTN: 07061999130660</span>
        </div>
      </div>
    </div>
    <div class="text-right">
      <h2 class="font-headline font-bold text-2xl text-primary mb-2">COMPROBANTE DE  </br>PAGO PARCIAL</h2>
      <div class="space-y-1">
        <p class="text-xs font-label uppercase tracking-widest text-on-surface-variant">Número</p>
        <p class="font-headline font-bold text-lg">${data.invoiceNumber}</p>
        <p class="text-xs font-label uppercase tracking-widest text-on-surface-variant mt-4">Fecha</p>
        <p class="font-medium">${this.formatDate(data.createdAt)}</p>
      </div>
    </div>
  </header>

  <!-- Patient & Order Details -->
  <div class="grid grid-cols-2 gap-8 mb-12 p-8 bg-surface-container-low rounded-xl border border-surface-container">
    <div>
      <h3 class="text-xs font-label uppercase tracking-widest text-on-surface-variant mb-4 border-b border-outline-variant/30 pb-2">Información del Paciente</h3>
      <div class="space-y-1">
        <p class="font-headline font-bold text-xl text-on-background">${data.patient.firstName} ${data.patient.lastName}</p>
        <p class="text-on-surface-variant text-sm">ID: ${data.patient.documentNumber}</p>
      </div>
    </div>
    <div>
      <h3 class="text-xs font-label uppercase tracking-widest text-on-surface-variant mb-4 border-b border-outline-variant/30 pb-2">Orden de Referencia</h3>
      <p class="font-headline font-bold text-xl text-on-background">${data.order.orderNumber}</p>
      <p class="text-on-surface-variant text-sm mt-1">Estado: ${this.mapOrderStatus(data.order.status)}</p>
    </div>
  </div>

  <!-- Table of Services -->
  <div class="flex-grow">
    <table class="w-full text-left">
      <thead>
        <tr class="border-b-2 border-primary/20">
          <th class="py-4 text-xs font-label uppercase tracking-widest text-on-surface-variant w-1/4">Código</th>
          <th class="py-4 text-xs font-label uppercase tracking-widest text-on-surface-variant">Descripción del Examen / Servicio</th>
          <th class="py-4 text-xs font-label uppercase tracking-widest text-on-surface-variant text-right">Precio</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-surface-container">
        ${this.buildExamRows(data.order.orderExams)}
      </tbody>
    </table>
  </div>

  <!-- Financial Summary -->
  <div class="mt-12 flex flex-row justify-between items-start gap-12 border-t-2 border-surface-container pt-8">
    <!-- Left: Status & Remarks -->
    <div class="w-1/2">
      <div class="mb-6">
        ${this.buildStatusBadge(data.paymentStatus)}
      </div>
      <div class="p-4 rounded-lg bg-surface-container-low border border-outline-variant/20">
        <p class="text-xs text-on-surface-variant font-label uppercase tracking-wider mb-2">Observaciones</p>
        <p class="text-sm text-on-surface-variant italic leading-relaxed">${this.buildObservations(data.paymentStatus)}</p>
      </div>
    </div>

    <!-- Right: Totals -->
    <div class="w-1/3 space-y-3">
      <div class="flex justify-between text-on-surface-variant">
        <span class="text-sm">Subtotal</span>
        <span class="font-medium text-on-surface">${this.formatMoney(data.subtotal)}</span>
      </div>
      <div class="flex justify-between text-on-surface-variant">
        <span class="text-sm">Descuento</span>
        <span class="font-medium text-on-surface">-${this.formatMoney(data.discountAmount)}</span>
      </div>
      <div class="h-px bg-surface-container-high my-2"></div>
      <div class="flex justify-between items-center text-on-background">
        <span class="font-headline font-bold">Total</span>
        <span class="font-headline font-extrabold text-xl">${this.formatMoney(data.total)}</span>
      </div>
      ${this.buildPendingSection(data)}
    </div>
  </div>

  <!-- Footer -->
  <footer class="mt-24 pt-12 border-t border-surface-container">
    <div class="grid grid-cols-2 gap-12">
      <div class="flex flex-col justify-between">
        <div class="space-y-2">
          <p class="font-headline font-bold text-on-background">Gracias por su confianza.</p>
          <p class="text-sm text-on-surface-variant max-w-xs leading-relaxed">Nos comprometemos con la precisión de cada diagnóstico para el bienestar de su salud.</p>
        </div>
        <div class="mt-8 text-[10px] text-outline font-label uppercase tracking-widest">
          Comprobante generado el ${this.formatDateTime(now)}
        </div>
      </div>
      <div class="flex flex-col items-end justify-end">
        <div class="w-64 border-b border-on-surface/40 mb-3"></div>
        <p class="text-xs font-label uppercase tracking-widest text-on-surface-variant font-bold">Firma Autorizada</p>
        <p class="text-[10px] text-outline-variant mt-1">Administración - Laboratorio Clínico</p>
      </div>
    </div>
  </footer>

</div>
</body>
</html>`;
  }

  /**
   * Generates the invoice HTML and prints it directly via a hidden iframe.
   */
  printDirectly(data: InvoicePrintData): void {
    const html = this.generateHtml(data);

    // Create a hidden iframe
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = 'none';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      document.body.removeChild(iframe);
      alert('Error: No se pudo generar la impresión.');
      return;
    }

    doc.open();
    doc.write(html);
    doc.close();

    // Wait for external resources (like Tailwind CDN and fonts) to load before printing
    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();

      // Remove the iframe after printing is done (or print dialog is closed)
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 1000);
    }, 1500); // 1.5 second delay to ensure Tailwind is applied to the iframe
  }
}
