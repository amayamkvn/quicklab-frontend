import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiResponse, Patient } from '../../shared/interfaces';
import { environment } from '../../../environments/environment';

@Injectable({
    providedIn: 'root'
})
export class PatientsService {
    private readonly API_URL = `${environment.apiUrl}${environment.endpoints.patients}`;

    constructor(private http: HttpClient) { }

    findAll(page: number = 1, limit: number = 10, search?: string): Observable<ApiResponse<Patient[]>> {
        if (search) {
            const params = new HttpParams().set('q', search);
            return this.http.get<ApiResponse<Patient[]>>(`${this.API_URL}/search`, { params });
        }

        let params = new HttpParams()
            .set('page', page.toString())
            .set('limit', limit.toString());

        return this.http.get<ApiResponse<Patient[]>>(this.API_URL, { params });
    }

    findOne(id: string): Observable<ApiResponse<Patient>> {
        return this.http.get<ApiResponse<Patient>>(`${this.API_URL}/${id}`);
    }

    getPatientRecord(id: string): Observable<ApiResponse<any>> {
        return this.http.get<ApiResponse<any>>(`${this.API_URL}/${id}/records`);
    }

    create(patient: Partial<Patient>): Observable<ApiResponse<Patient>> {
        return this.http.post<ApiResponse<Patient>>(this.API_URL, patient);
    }

    update(id: string, patient: Partial<Patient>): Observable<ApiResponse<Patient>> {
        return this.http.patch<ApiResponse<Patient>>(`${this.API_URL}/${id}`, patient);
    }

    remove(id: string): Observable<ApiResponse<void>> {
        return this.http.delete<ApiResponse<void>>(`${this.API_URL}/${id}`);
    }

    sendResultsByEmail(patientId: string, orderId: string, payload: {
        patientName: string;
        patientEmail: string;
        orderNumber: string;
        orderDate: string;
        results: { examName: string; value: string; unit: string; reference: string; observations?: string }[];
    }): Observable<ApiResponse<any>> {
        return this.http.post<ApiResponse<any>>(
            `${this.API_URL}/${patientId}/orders/${orderId}/send-results`,
            payload
        );
    }
}
