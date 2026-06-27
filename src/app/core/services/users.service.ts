import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, User } from '../../shared/interfaces';

@Injectable({
    providedIn: 'root'
})
export class UsersService {
    private readonly API_URL = `${environment.apiUrl}/users`;

    constructor(private http: HttpClient) { }

    findAll(page: number = 1, limit: number = 10, search?: string): Observable<ApiResponse<User[]>> {
        let params = new HttpParams()
            .set('page', page.toString())
            .set('limit', limit.toString());

        if (search) {
            params = params.set('search', search);
        }

        return this.http.get<ApiResponse<User[]>>(this.API_URL, { params });
    }

    findOne(id: string): Observable<ApiResponse<User>> {
        return this.http.get<ApiResponse<User>>(`${this.API_URL}/${id}`);
    }

    create(user: Partial<User>): Observable<ApiResponse<User>> {
        return this.http.post<ApiResponse<User>>(this.API_URL, user);
    }

    update(id: string, user: Partial<User>): Observable<ApiResponse<User>> {
        return this.http.patch<ApiResponse<User>>(`${this.API_URL}/${id}`, user);
    }

    remove(id: string): Observable<ApiResponse<void>> {
        return this.http.delete<ApiResponse<void>>(`${this.API_URL}/${id}`);
    }
}
