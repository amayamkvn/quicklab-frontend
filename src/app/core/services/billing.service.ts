import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiResponse } from '../../shared/interfaces';
import { environment } from '../../../environments/environment';

@Injectable({
    providedIn: 'root'
})
export class BillingService {
    private readonly API_URL = `${environment.apiUrl}${environment.endpoints.billing}`;

    constructor(private http: HttpClient) {}

    createFromOrder(dto: {
        orderId: string;
        paymentMethod: string;
        paymentPercent: number;
        promotionId?: string;
    }): Observable<ApiResponse<any>> {
        return this.http.post<ApiResponse<any>>(`${this.API_URL}/from-order`, dto);
    }

    findByOrder(orderId: string): Observable<ApiResponse<any[]>> {
        return this.http.get<ApiResponse<any[]>>(`${this.API_URL}/order/${orderId}`);
    }

    findOne(id: string): Observable<ApiResponse<any>> {
        return this.http.get<ApiResponse<any>>(`${this.API_URL}/${id}`);
    }

    getPdfUrl(invoiceId: string): string {
        return `${this.API_URL}/${invoiceId}/pdf`;
    }

    getCashClosing(startDate: string, endDate: string): Observable<ApiResponse<any>> {
        return this.http.get<ApiResponse<any>>(`${this.API_URL}/cash-closing`, {
            params: { startDate, endDate }
        });
    }
}
