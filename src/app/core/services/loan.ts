import { API_BASE_URL } from '../api-url';
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  LoanApplication,
  LoanDocument,
  LoanRequest,
  StatusUpdateRequest,
} from '../models/loan.model';

@Injectable({ providedIn: 'root' })
export class LoanService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_BASE_URL) + '/loans';

  // Customer Flow
  submitLoan(payload: LoanRequest): Observable<LoanApplication> {
    return this.http.post<LoanApplication>(this.apiUrl, payload);
  }

  getMyApplications(): Observable<LoanApplication[]> {
    return this.http.get<LoanApplication[]>(`${this.apiUrl}/my-applications`);
  }

  // Banker Flow
  getAssignedApplications(): Observable<LoanApplication[]> {
    return this.http.get<LoanApplication[]>(`${this.apiUrl}/assigned`);
  }

  updateStatus(loanId: number, payload: StatusUpdateRequest): Observable<LoanApplication> {
    return this.http.patch<LoanApplication>(`${this.apiUrl}/${loanId}/status`, payload);
  }

  addCustomerRemark(loanId: number, remarks: string): Observable<LoanApplication> {
    return this.http.post<LoanApplication>(`${this.apiUrl}/${loanId}/remarks`, { remarks });
  }

  // Add LoanDocument to your imports from '../models/loan.model'

  uploadAndResubmitDocuments(
    loanId: number,
    files: File[],
    remarks?: string,
  ): Observable<LoanDocument[]> {
    const formData = new FormData();
    files.forEach((file) => formData.append('files', file, file.name));
    const trimmedRemarks = remarks?.trim();
    if (trimmedRemarks) {
      formData.append('remarks', trimmedRemarks);
    }
    return this.http.post<LoanDocument[]>(`${this.apiUrl}/${loanId}/resubmit-documents`, formData);
  }

  getLoanDocuments(loanId: number): Observable<LoanDocument[]> {
    return this.http.get<LoanDocument[]>(`${this.apiUrl}/${loanId}/documents`);
  }

  downloadDocumentBlob(docId: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/documents/${docId}/download`, { responseType: 'blob' });
  }

  verifyDocument(docId: number, verified = true): Observable<LoanDocument> {
    return this.http.patch<LoanDocument>(
      `${this.apiUrl}/documents/${docId}/verify?verified=${verified}`,
      {},
    );
  }
}
