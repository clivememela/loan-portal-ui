export type ApplicationStatus =
  'SUBMITTED' | 'UNDER_REVIEW' | 'DOCS_REQUIRED' | 'APPROVED' | 'REJECTED';

export interface ExistingLoan {
  id?: number;
  lenderName: string;
  loanType: string;
  outstandingBalance: number;
  monthlyInstallment: number;
}

export interface LoanRequest {
  idNumber: string;
  phoneNumber: string;
  employmentStatus: string;
  employerName: string;
  monthlyIncome: number;
  loanType: string;
  requestedAmount: number;
  tenureMonths: number;
  existingLoans: ExistingLoan[];
}

export interface LoanAuditEntry {
  id: number;
  actorName: string;
  actorRole: string;
  createdAt: string;
  actionSummary: string;
  remarks?: string | null;
}

export interface LoanApplication {
  id: number;
  applicationNumber: string;
  customerName: string;
  customerEmail: string;
  assignedBankerName: string;
  idNumber: string;
  phoneNumber: string;
  employmentStatus: string;
  employerName: string;
  monthlyIncome: number;
  loanType: string;
  requestedAmount: number;
  tenureMonths: number;
  status: ApplicationStatus;
  bankerRemarks: string | null;
  totalExistingMonthlyDebt: number;
  existingLoans: ExistingLoan[];
  auditTrail?: LoanAuditEntry[];
  createdAt: string;
}

export interface StatusUpdateRequest {
  status: ApplicationStatus;
  remarks: string;
}

export interface LoanDocument {
  id: number;
  fileName: string;
  contentType: string;
  fileSize: number;
  verified: boolean;
  uploadedAt: string;
}
