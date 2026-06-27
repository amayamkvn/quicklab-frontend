import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { DividerModule } from 'primeng/divider';
import { SkeletonModule } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';
import { DynamicDialogRef, DynamicDialogConfig } from 'primeng/dynamicdialog';
import { OrdersService } from '../../../core/services/orders.service';
import { Order, OrderStatus, PaymentStatus } from '../../interfaces';

@Component({
  selector: 'app-order-detail-modal',
  standalone: true,
  imports: [
    CommonModule,
    ButtonModule,
    TagModule,
    DividerModule,
    SkeletonModule,
    TableModule,
  ],
  templateUrl: './order-detail-modal.component.html',
  styleUrls: ['./order-detail-modal.component.scss']
})
export class OrderDetailModalComponent implements OnInit {
  order: Order | null = null;
  loading = true;

  constructor(
    private ordersService: OrdersService,
    public ref: DynamicDialogRef,
    public config: DynamicDialogConfig
  ) {}

  ngOnInit(): void {
    const orderId: string = this.config.data?.orderId;
    if (orderId) {
      this.ordersService.findOne(orderId).subscribe({
        next: (res) => {
          if (res.success) this.order = res.data;
          this.loading = false;
        },
        error: () => {
          this.loading = false;
          this.ref.close();
        }
      });
    } else {
      this.loading = false;
    }
  }

  getStatusSeverity(status: OrderStatus): 'success' | 'info' | 'warn' | 'danger' | 'secondary' | 'contrast' {
    const map: Record<string, any> = {
      [OrderStatus.COMPLETED]: 'success',
      [OrderStatus.PENDING]: 'warn',
      [OrderStatus.IN_PROGRESS]: 'info',
      [OrderStatus.CANCELLED]: 'danger',
    };
    return map[status] ?? 'info';
  }

  getStatusLabel(status: OrderStatus): string {
    const map: Record<string, string> = {
      [OrderStatus.COMPLETED]: 'Completada',
      [OrderStatus.PENDING]: 'Pendiente',
      [OrderStatus.IN_PROGRESS]: 'En Proceso',
      [OrderStatus.CANCELLED]: 'Cancelada',
    };
    return map[status] ?? status;
  }

  getPaymentSeverity(status: PaymentStatus): 'success' | 'info' | 'warn' | 'danger' | 'secondary' | 'contrast' {
    const map: Record<string, any> = {
      [PaymentStatus.PAID]: 'success',
      [PaymentStatus.PARTIAL]: 'warn',
      [PaymentStatus.UNPAID]: 'danger',
    };
    return map[status] ?? 'info';
  }

  getPaymentLabel(status: PaymentStatus): string {
    const map: Record<string, string> = {
      [PaymentStatus.PAID]: 'Pagado',
      [PaymentStatus.PARTIAL]: 'Parcial',
      [PaymentStatus.UNPAID]: 'Sin Pago',
    };
    return map[status] ?? status;
  }

  getRemainingAmount(): number {
    if (!this.order) return 0;
    const subtotal = Number(this.order.totalAmount || 0);
    const discount = Number(this.order.discountAmount || 0);
    const total = Math.max(0, subtotal - discount);
    return Math.max(0, total - Number(this.order.amountPaid || 0));
  }

  close(): void {
    this.ref.close();
  }
}
