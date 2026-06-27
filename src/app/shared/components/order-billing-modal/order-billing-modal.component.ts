import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DropdownModule } from 'primeng/dropdown';
import { TagModule } from 'primeng/tag';
import { DividerModule } from 'primeng/divider';
import { SkeletonModule } from 'primeng/skeleton';
import { RadioButtonModule } from 'primeng/radiobutton';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { DynamicDialogRef, DynamicDialogConfig } from 'primeng/dynamicdialog';
import { OrdersService } from '../../../core/services/orders.service';
import { BillingService } from '../../../core/services/billing.service';
import { PromotionsService } from '../../../core/services/promotions.service';
import { AuthService } from '../../../core/services/auth.service';
import { InvoicePrintService } from '../../../core/services/invoice-print.service';
import { Order, OrderStatus, PaymentStatus } from '../../interfaces';

@Component({
  selector: 'app-order-billing-modal',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ButtonModule,
    DropdownModule,
    TagModule,
    DividerModule,
    SkeletonModule,
    RadioButtonModule,
    ToastModule,
  ],
  providers: [MessageService],
  templateUrl: './order-billing-modal.component.html',
  styleUrls: ['./order-billing-modal.component.scss'],
})
export class OrderBillingModalComponent implements OnInit {
  order: Order | null = null;
  loading = true;
  saving = false;
  existingInvoice: any = null;
  promotions: any[] = [];

  // Form model
  paymentMethod = 'cash';
  paymentPercent = 100;
  selectedPromotionId: string | null = null;

  // Computed values — updated explicitly by recalculate(), never via getters
  subtotal = 0;
  discountAmount = 0;
  total = 0;
  previouslyPaid = 0;
  payingNow = 0;
  remainingAmount = 0;

  // Payment options as a plain property — avoids infinite CD loop from getter returning new arrays
  paymentOptions: { label: string; value: number; badge: string; amount: number }[] = [
    { label: 'Pago 50%', value: 50, badge: 'Abono Inicial', amount: 0 },
    { label: 'Pago 100%', value: 100, badge: 'Pago Completo', amount: 0 },
  ];

  paymentMethods = [
    { label: 'Efectivo', value: 'cash' },
    { label: 'Tarjeta', value: 'card' },
    { label: 'Transferencia', value: 'transfer' },
  ];

  constructor(
    private ordersService: OrdersService,
    private billingService: BillingService,
    private promotionsService: PromotionsService,
    private authService: AuthService,
    private messageService: MessageService,
    private invoicePrint: InvoicePrintService,
    public ref: DynamicDialogRef,
    public config: DynamicDialogConfig
  ) {}

  ngOnInit(): void {
    const orderId: string = this.config.data?.orderId;
    if (!orderId) { this.loading = false; return; }

    // Load order
    this.ordersService.findOne(orderId).subscribe({
      next: (res) => {
        if (res.success) {
          this.order = res.data;
          this.subtotal = Number(this.order!.totalAmount);
          // PostgreSQL returns decimal columns as strings — force Number()
          this.previouslyPaid = Number(this.order!.amountPaid ?? 0);
          this.discountAmount = Number((this.order as any).discountAmount ?? 0);

          // If a partial payment already exists, lock the promotion to the one already used.
          // We pre-select it so the UI shows the applied promotion; the dropdown will be disabled.
          if (this.previouslyPaid > 0 && (this.order as any).promotionId) {
            this.selectedPromotionId = (this.order as any).promotionId;
          }

          this.recalculate();

          // Check existing invoice
          this.billingService.findByOrder(orderId).subscribe({
            next: (invRes) => {
              if (invRes.success && invRes.data && invRes.data.length > 0) {
                this.existingInvoice = invRes.data[0];
              }
              this.loading = false;
            },
            error: () => { this.loading = false; }
          });
        } else {
          this.loading = false;
        }
      },
      error: () => { this.loading = false; }
    });

    // Load active promotions (independent — doesn't affect loading state)
    this.promotionsService.findActive().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.promotions = res.data.map((p: any) => ({
            label: `${p.name} (${p.discountPercentage || 0}%)`,
            value: p.id,
            discountPercentage: Number(p.discountPercentage || 0),
            discountAmount: Number(p.discountAmount || 0),
            type: p.type,
          }));
        }
      }
    });
  }

  /** True when a prior partial payment exists — locks the promotion field. */
  get isPromotionLocked(): boolean {
    return this.previouslyPaid > 0;
  }

  onPromotionChange(): void {
    if (!this.selectedPromotionId) {
      this.discountAmount = 0;
    } else {
      const promo = this.promotions.find(p => p.value === this.selectedPromotionId);
      if (promo) {
        if (promo.type === 'porcentaje') {
          this.discountAmount = (this.subtotal * promo.discountPercentage) / 100;
        } else {
          this.discountAmount = promo.discountAmount;
        }
        this.discountAmount = Math.min(this.discountAmount, this.subtotal);
      }
    }
    this.recalculate();
  }

  recalculate(): void {
    this.total = this.subtotal - this.discountAmount;
    this.remainingAmount = Math.max(0, this.total - this.previouslyPaid);

    // If partial payment already exists, always pay the full remaining balance
    if (this.previouslyPaid > 0) {
      this.paymentPercent = 100;
    }

    this.payingNow = (this.paymentPercent / 100) * this.remainingAmount;
    if (this.payingNow < 0) this.payingNow = 0;

    // Rebuild payment options (plain property assignment — no CD loop)
    this.updatePaymentOptions();
  }

  /** Rebuilds payment options based on current state. Call after recalculate(). */
  private updatePaymentOptions(): void {
    if (this.previouslyPaid > 0) {
      this.paymentOptions = [{
        label: 'Saldo Restante',
        value: 100,
        badge: 'Pago Pendiente',
        amount: this.remainingAmount,
      }];
    } else {
      this.paymentOptions = [
        { label: 'Pago 50%', value: 50, badge: 'Abono Inicial', amount: this.total * 0.5 },
        { label: 'Pago 100%', value: 100, badge: 'Pago Completo', amount: this.total },
      ];
    }
  }

  onPaymentPercentChange(): void {
    this.recalculate();
  }

  get isFullyPaid(): boolean {
    return this.existingInvoice?.status === 'paid' ||
      (this.order?.paymentStatus as any) === 'paid';
  }

  /** True when any payment has been made (partial OR full) — enables print button */
  get hasAnyPayment(): boolean {
    return !!this.existingInvoice || this.previouslyPaid > 0;
  }

  onSubmit(): void {
    if (!this.order) return;
    this.saving = true;

    this.billingService.createFromOrder({
      orderId: this.order.id,
      paymentMethod: this.paymentMethod,
      paymentPercent: this.paymentPercent,
      promotionId: this.selectedPromotionId || undefined,
    }).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.existingInvoice = res.data;
          if (this.order) {
            const totalPaid = this.previouslyPaid + this.payingNow;
            this.order.amountPaid = totalPaid;
            this.previouslyPaid = totalPaid;
            this.recalculate();
            if (totalPaid >= this.total) {
              (this.order as any).paymentStatus = 'paid';
            } else {
              (this.order as any).paymentStatus = 'partial';
            }
          }
          const label = this.previouslyPaid > 0 ? 'Saldo restante' : (this.paymentPercent === 100 ? 'Pago completo' : 'Abono del 50%');
          this.messageService.add({
            severity: 'success',
            summary: '¡Pago registrado!',
            detail: `${label} registrado correctamente. Factura N° ${res.data.invoiceNumber}`,
            life: 5000
          });
        } else {
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'No se pudo registrar el pago. Intente nuevamente.',
            life: 5000
          });
        }
        this.saving = false;
      },
      error: (err) => {
        const detail = err?.error?.message || 'Error al comunicarse con el servidor.';
        this.messageService.add({
          severity: 'error',
          summary: 'Error al registrar pago',
          detail,
          life: 6000
        });
        this.saving = false;
      }
    });
  }

  printInvoice(): void {
    if (!this.order) return;

    const payStatus: 'paid' | 'partial' | 'unpaid' =
      this.isFullyPaid ? 'paid' :
      this.previouslyPaid > 0 ? 'partial' : 'unpaid';

    this.invoicePrint.printDirectly({
      invoiceNumber: this.existingInvoice?.invoiceNumber || '—',
      createdAt: this.existingInvoice?.createdAt || new Date(),
      patient: {
        firstName: this.order.patient?.firstName || '',
        lastName: this.order.patient?.lastName || '',
        documentNumber: this.order.patient?.documentNumber || '',
      },
      order: {
        orderNumber: this.order.orderNumber,
        status: this.order.status,
        orderExams: (this.order.orderExams || []).map(oe => ({
          examType: oe.examType,
          price: Number(oe.price),
        })),
      },
      subtotal: this.subtotal,
      discountAmount: this.discountAmount,
      total: this.total,
      amountPaid: this.previouslyPaid,
      paymentStatus: payStatus,
    });
  }

  close(): void {
    this.ref.close(this.existingInvoice ? true : false);
  }

  getPaymentLabel(status: string): string {
    const m: Record<string, string> = { paid: 'Pagado', partial: 'Parcial', unpaid: 'Sin Pago' };
    return m[status] || status;
  }

  getPaymentSeverity(status: string): any {
    const m: Record<string, any> = { paid: 'success', partial: 'warn', unpaid: 'danger' };
    return m[status] || 'info';
  }
}
