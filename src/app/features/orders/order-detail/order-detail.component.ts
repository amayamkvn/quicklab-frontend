import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { TagModule } from 'primeng/tag';
import { TableModule } from 'primeng/table';
import { OrdersService } from '../../../core/services/orders.service';
import { Order, OrderStatus } from '../../../shared/interfaces';

@Component({
    selector: 'app-order-detail',
    standalone: true,
    imports: [
        CommonModule,
        RouterModule,
        ButtonModule,
        CardModule,
        TagModule,
        TableModule
    ],
    templateUrl: './order-detail.component.html'
})
export class OrderDetailComponent implements OnInit {
    order: Order | null = null;
    loading: boolean = true;

    constructor(
        private ordersService: OrdersService,
        private route: ActivatedRoute,
        private router: Router
    ) { }

    ngOnInit(): void {
        const id = this.route.snapshot.paramMap.get('id');
        if (id) {
            this.loadOrder(id);
        } else {
            this.router.navigate(['/app/orders']);
        }
    }

    loadOrder(id: string): void {
        this.loading = true;
        this.ordersService.findOne(id).subscribe({
            next: (response) => {
                if (response.success) {
                    this.order = response.data;
                }
                this.loading = false;
            },
            error: (error) => {
                console.error('Error loading order', error);
                this.loading = false;
                this.router.navigate(['/app/orders']);
            }
        });
    }

    goBack(): void {
        this.router.navigate(['/app/orders']);
    }

    getStatusSeverity(status: OrderStatus): "success" | "info" | "warn" | "danger" | "secondary" | "contrast" {
        switch (status) {
            case OrderStatus.COMPLETED:
                return 'success';
            case OrderStatus.PENDING:
                return 'warn';
            case OrderStatus.IN_PROGRESS:
                return 'info';
            case OrderStatus.CANCELLED:
                return 'danger';
            default:
                return 'info';
        }
    }
}
