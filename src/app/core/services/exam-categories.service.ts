import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiResponse, ExamCategoryModel } from '../../shared/interfaces';
import { environment } from '../../../environments/environment';

@Injectable({
    providedIn: 'root'
})
export class ExamCategoriesService {
    private readonly API_URL = `${environment.apiUrl}/exam-categories`;

    constructor(private http: HttpClient) { }

    findAll(): Observable<ApiResponse<ExamCategoryModel[]>> {
        return this.http.get<ApiResponse<ExamCategoryModel[]>>(this.API_URL);
    }

    findOne(id: string): Observable<ApiResponse<ExamCategoryModel>> {
        return this.http.get<ApiResponse<ExamCategoryModel>>(`${this.API_URL}/${id}`);
    }

    create(category: Partial<ExamCategoryModel>): Observable<ApiResponse<ExamCategoryModel>> {
        return this.http.post<ApiResponse<ExamCategoryModel>>(this.API_URL, category);
    }

    update(id: string, category: Partial<ExamCategoryModel>): Observable<ApiResponse<ExamCategoryModel>> {
        return this.http.patch<ApiResponse<ExamCategoryModel>>(`${this.API_URL}/${id}`, category);
    }

    remove(id: string): Observable<ApiResponse<void>> {
        return this.http.delete<ApiResponse<void>>(`${this.API_URL}/${id}`);
    }
}
