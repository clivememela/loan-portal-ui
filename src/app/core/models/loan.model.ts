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

const STATUS_BADGE_CLASSES: Record<string, string> = {
  SUBMITTED: 'bg-blue-100 text-blue-800',
  UNDER_REVIEW: 'bg-amber-100 text-amber-800',
  DOCS_REQUIRED: 'bg-purple-100 text-purple-800',
  APPROVED: 'bg-emerald-100 text-emerald-800',
  REJECTED: 'bg-red-100 text-red-800',
};

const STATUS_BORDER_CLASSES: Record<string, string> = {
  APPROVED: 'border-emerald-500',
  REJECTED: 'border-red-500',
  UNDER_REVIEW: 'border-amber-500',
  DOCS_REQUIRED: 'border-purple-500',
};

export function statusBadgeClass(status: string): string {
  return STATUS_BADGE_CLASSES[status] ?? 'bg-slate-100 text-slate-800';
}

export function statusBorderClass(status: string): string {
  return STATUS_BORDER_CLASSES[status] ?? 'border-blue-500';
}
