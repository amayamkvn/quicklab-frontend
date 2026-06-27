import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { SkeletonModule } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';
import { TooltipModule } from 'primeng/tooltip';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { BillingService } from '../../core/services/billing.service';

interface CashClosingData {
  totalOrders: number;
  totalSales: number;
  totalCollected: number;
  totalDiscount: number;
  totalDebt: number;
  debtorCount: number;
  cashTotal: number;
  cardTotal: number;
  transferTotal: number;
  debtors: any[];
  orders: any[];
}

@Component({
  selector: 'app-cash-closing',
  standalone: true,
  imports: [
    CommonModule,
    ButtonModule,
    TagModule,
    SkeletonModule,
    TableModule,
    TooltipModule,
    PageHeaderComponent,
  ],
  templateUrl: './cash-closing.component.html',
  styleUrls: ['./cash-closing.component.scss'],
})
export class CashClosingComponent implements OnInit {
  loading = true;
  activeTab: 'today' | 'week' | 'month' = 'today';
  data: CashClosingData | null = null;

  periodLabel = '';

  constructor(private billingService: BillingService) {}

  ngOnInit(): void {
    this.loadData();
  }

  setTab(tab: 'today' | 'week' | 'month'): void {
    this.activeTab = tab;
    this.loadData();
  }

  private getDateRange(): { startDate: string; endDate: string } {
    const now = new Date();
    let start: Date;
    const end = new Date(now);

    switch (this.activeTab) {
      case 'today':
        start = new Date(now);
        this.periodLabel = now.toLocaleDateString('es-HN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
        break;
      case 'week':
        start = new Date(now);
        const dayOfWeek = start.getDay();
        const diff = dayOfWeek === 0 ? 6 : dayOfWeek - 1; // Monday = start
        start.setDate(start.getDate() - diff);
        this.periodLabel = `${start.toLocaleDateString('es-HN', { day: 'numeric', month: 'short' })} — ${end.toLocaleDateString('es-HN', { day: 'numeric', month: 'short', year: 'numeric' })}`;
        break;
      case 'month':
        start = new Date(now.getFullYear(), now.getMonth(), 1);
        this.periodLabel = now.toLocaleDateString('es-HN', { month: 'long', year: 'numeric' });
        break;
    }

    const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return { startDate: fmt(start!), endDate: fmt(end) };
  }

  loadData(): void {
    this.loading = true;
    const { startDate, endDate } = this.getDateRange();

    this.billingService.getCashClosing(startDate, endDate).subscribe({
      next: (res) => {
        if (res.success) {
          this.data = res.data;
        }
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      },
    });
  }

  getPaymentStatusSeverity(status: string): 'success' | 'warn' | 'danger' | 'info' {
    const map: Record<string, any> = {
      paid: 'success',
      partial: 'warn',
      unpaid: 'danger',
    };
    return map[status] ?? 'info';
  }

  getPaymentStatusLabel(status: string): string {
    const map: Record<string, string> = {
      paid: 'Pagado',
      partial: 'Parcial',
      unpaid: 'Sin pagar',
    };
    return map[status] ?? status;
  }

  get maxPaymentMethod(): number {
    if (!this.data) return 1;
    return Math.max(this.data.cashTotal, this.data.cardTotal, this.data.transferTotal, 1);
  }

  printReport(): void {
    window.print();
  }
}
