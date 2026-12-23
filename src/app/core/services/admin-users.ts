import { API_BASE_URL } from '../api-url';
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
export interface ManagedUser {
  id: number;
  fullName: string;
  email: string;
  role: 'CUSTOMER' | 'BANKER';
}

export interface UserMutation {
  fullName: string;
  email: string;
  role: 'CUSTOMER' | 'BANKER';
  password?: string;
}

@Injectable({ providedIn: 'root' })
export class AdminUsersService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_BASE_URL) + '/admin/users';

  list(): Observable<ManagedUser[]> {
    return this.http.get<ManagedUser[]>(this.apiUrl);
  }

  create(request: UserMutation): Observable<ManagedUser> {
    return this.http.post<ManagedUser>(this.apiUrl, request);
  }

  update(id: number, request: UserMutation): Observable<ManagedUser> {
    return this.http.put<ManagedUser>(`${this.apiUrl}/${id}`, request);
  }
}
