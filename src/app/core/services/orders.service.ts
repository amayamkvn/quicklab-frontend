import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiResponse, Order } from '../../shared/interfaces';
import { environment } from '../../../environments/environment';

@Injectable({
    providedIn: 'root'
})
export class OrdersService {
    private readonly API_URL = `${environment.apiUrl}${environment.endpoints.orders}`;

    constructor(private http: HttpClient) { }

    findAll(page: number = 1, limit: number = 10, search?: string): Observable<ApiResponse<Order[]>> {
        let params = new HttpParams()
            .set('page', page.toString())
            .set('limit', limit.toString());

        if (search) {
            params = params.set('search', search);
        }

        return this.http.get<ApiResponse<Order[]>>(this.API_URL, { params });
    }

    findOne(id: string): Observable<ApiResponse<Order>> {
        return this.http.get<ApiResponse<Order>>(`${this.API_URL}/${id}`);
    }

    findByStatus(status: string): Observable<ApiResponse<Order[]>> {
        return this.http.get<ApiResponse<Order[]>>(`${this.API_URL}/status/${status}`);
    }

    create(order: Partial<Order>): Observable<ApiResponse<Order>> {
        return this.http.post<ApiResponse<Order>>(this.API_URL, order);
    }

    update(id: string, order: Partial<Order>): Observable<ApiResponse<Order>> {
        return this.http.patch<ApiResponse<Order>>(`${this.API_URL}/${id}`, order);
    }

    remove(id: string): Observable<ApiResponse<void>> {
        return this.http.delete<ApiResponse<void>>(`${this.API_URL}/${id}`);
    }

    getStats(): Observable<ApiResponse<{
        totalOrders: number;
        ordersToday: number;
        pendingOrders: number;
        totalPatients: number;
        newPatientsToday: number;
        pendingResults: number;
        totalUsers: number;
        totalExamTypes: number;
        totalCategories: number;
    }>> {
        return this.http.get<ApiResponse<any>>(`${this.API_URL}/stats`);
    }
}
