import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, Result } from '../../shared/interfaces';

@Injectable({
    providedIn: 'root'
})
export class ResultsService {
    private readonly API_URL = `${environment.apiUrl}/results`;

    constructor(private http: HttpClient) { }

    findAll(page: number = 1, limit: number = 10, search?: string): Observable<ApiResponse<Result[]>> {
        let params = new HttpParams()
            .set('page', page.toString())
            .set('limit', limit.toString());

        if (search) {
            params = params.set('search', search);
        }

        return this.http.get<ApiResponse<Result[]>>(this.API_URL, { params });
    }

    findOne(id: string): Observable<ApiResponse<Result>> {
        return this.http.get<ApiResponse<Result>>(`${this.API_URL}/${id}`);
    }

    findByStatus(status: string): Observable<ApiResponse<Result[]>> {
        return this.http.get<ApiResponse<Result[]>>(`${this.API_URL}/status/${status}`);
    }

    findByOrder(orderId: string): Observable<ApiResponse<Result[]>> {
        return this.http.get<ApiResponse<Result[]>>(`${this.API_URL}/order/${orderId}`);
    }

    create(result: Partial<Result>): Observable<ApiResponse<Result>> {
        return this.http.post<ApiResponse<Result>>(this.API_URL, result);
    }

    update(id: string, result: Partial<Result>): Observable<ApiResponse<Result>> {
        return this.http.patch<ApiResponse<Result>>(`${this.API_URL}/${id}`, result);
    }

    remove(id: string): Observable<ApiResponse<void>> {
        return this.http.delete<ApiResponse<void>>(`${this.API_URL}/${id}`);
    }
}
