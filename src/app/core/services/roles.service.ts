import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../../shared/interfaces';

export interface Role {
    id: string;
    name: string;
    description: string;
    isActive: boolean;
    permissions: string[];
    createdAt: string;
    updatedAt: string;
}

@Injectable({
    providedIn: 'root'
})
export class RolesService {
    private readonly API_URL = `${environment.apiUrl}/roles`;

    constructor(private http: HttpClient) { }

    findAll(): Observable<ApiResponse<Role[]>> {
        return this.http.get<ApiResponse<Role[]>>(this.API_URL);
    }
    
    findActive(): Observable<ApiResponse<Role[]>> {
        return this.http.get<ApiResponse<Role[]>>(`${this.API_URL}/active`);
    }
}
