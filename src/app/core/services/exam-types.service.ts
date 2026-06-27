import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, ExamType, ExamCategoryModel } from '../../shared/interfaces';

@Injectable({
    providedIn: 'root'
})
export class ExamTypesService {
    private readonly API_URL = `${environment.apiUrl}/exam-types`;
    private readonly CATEGORIES_URL = `${environment.apiUrl}/exam-categories`;

    constructor(private http: HttpClient) { }

    findAll(page: number = 1, limit: number = 10, search?: string): Observable<ApiResponse<ExamType[]>> {
        let params = new HttpParams()
            .set('page', page.toString())
            .set('limit', limit.toString());

        if (search) {
            params = params.set('search', search);
        }

        return this.http.get<ApiResponse<ExamType[]>>(this.API_URL, { params });
    }

    findOne(id: string): Observable<ApiResponse<ExamType>> {
        return this.http.get<ApiResponse<ExamType>>(`${this.API_URL}/${id}`);
    }

    findCategories(): Observable<ApiResponse<ExamCategoryModel[]>> {
        return this.http.get<ApiResponse<ExamCategoryModel[]>>(this.CATEGORIES_URL);
    }

    create(examType: Partial<ExamType>): Observable<ApiResponse<ExamType>> {
        return this.http.post<ApiResponse<ExamType>>(this.API_URL, examType);
    }

    update(id: string, examType: Partial<ExamType>): Observable<ApiResponse<ExamType>> {
        return this.http.patch<ApiResponse<ExamType>>(`${this.API_URL}/${id}`, examType);
    }

    remove(id: string): Observable<ApiResponse<void>> {
        return this.http.delete<ApiResponse<void>>(`${this.API_URL}/${id}`);
    }
}
