import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiResponse, Promotion } from '../../shared/interfaces';
import { environment } from '../../../environments/environment';

@Injectable({
    providedIn: 'root'
})
export class PromotionsService {
    private readonly API_URL = `${environment.apiUrl}${environment.endpoints.promotions}`;

    constructor(private http: HttpClient) {}

    findAll(): Observable<ApiResponse<Promotion[]>> {
        return this.http.get<ApiResponse<Promotion[]>>(this.API_URL);
    }

    findActive(): Observable<ApiResponse<Promotion[]>> {
        return this.http.get<ApiResponse<Promotion[]>>(`${this.API_URL}/active`);
    }

    findOne(id: string): Observable<ApiResponse<Promotion>> {
        return this.http.get<ApiResponse<Promotion>>(`${this.API_URL}/${id}`);
    }

    create(data: Partial<Promotion>): Observable<ApiResponse<Promotion>> {
        return this.http.post<ApiResponse<Promotion>>(this.API_URL, data);
    }

    update(id: string, data: Partial<Promotion>): Observable<ApiResponse<Promotion>> {
        return this.http.patch<ApiResponse<Promotion>>(`${this.API_URL}/${id}`, data);
    }

    remove(id: string): Observable<ApiResponse<void>> {
        return this.http.delete<ApiResponse<void>>(`${this.API_URL}/${id}`);
    }

    calculateDiscount(promotionId: string, orderAmount: number): Observable<ApiResponse<any>> {
        return this.http.post<ApiResponse<any>>(`${this.API_URL}/${promotionId}/calculate`, { orderAmount });
    }
}
