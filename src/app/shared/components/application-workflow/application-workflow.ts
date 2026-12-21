import { Component, computed, inject, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ApplicationStatus, LoanApplication } from '../../../core/models/loan.model';
import { AuthService } from '../../../core/services/auth';

type StepState = 'complete' | 'current' | 'upcoming' | 'skipped';

interface WorkflowStep {
  label: string;
  state: StepState;
}

const stageRank: Record<ApplicationStatus, number> = {
  SUBMITTED: 0,
  UNDER_REVIEW: 1,
  DOCS_REQUIRED: 2,
  APPROVED: 3,
  REJECTED: 3,
};

@Component({
  selector: 'app-application-workflow',
  standalone: true,
  imports: [MatIconModule],
  template: `
    <div class="text-xs">
      <div class="flex flex-wrap items-center gap-x-1 gap-y-1">
        @for (step of steps(); track step.label; let last = $last) {
          <div class="flex items-center gap-1">
            <span
              class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold whitespace-nowrap"
              [class]="stepClass(step.state)"
            >
              <mat-icon class="!h-3 !w-3 !text-[12px]">{{ stepIcon(step.state) }}</mat-icon>
              {{ step.label }}
            </span>
            @if (!last) {
              <span class="text-slate-400">›</span>
            }
          </div>
        }
      </div>
      <div
        class="mt-2 flex items-center gap-1"
        [class]="actionRequiredBy() ? 'text-amber-700' : 'text-emerald-700'"
      >
        <mat-icon class="!h-4 !w-4 !text-[16px]">person</mat-icon>
        <span>
          Last actioned by <strong class="font-semibold">{{ lastActionedBy() }}</strong>
          @if (actionRequiredBy(); as actor) {
            and action is required by <strong class="font-semibold">{{ actor }}</strong>
          } @else {
            and no further action is required
          }
        </span>
      </div>
    </div>
  `,
})
export class ApplicationWorkflow {
  private readonly auth = inject(AuthService);

  readonly application = input.required<LoanApplication>();

  readonly steps = computed<WorkflowStep[]>(() => {
    const status = this.application().status;
    const rank = stageRank[status];

    return [
      {
        label: 'Submitted',
        state: rank === 0 ? 'current' : 'complete',
      },
      {
        label: 'Under Review',
        state: rank === 0 ? 'upcoming' : rank === 1 ? 'current' : 'complete',
      },
      {
        label: 'Docs Required',
        state:
          status === 'REJECTED'
            ? 'skipped'
            : rank === 2
              ? 'current'
              : rank > 2
                ? 'complete'
                : 'upcoming',
      },
      {
        label: status === 'APPROVED' ? 'Approved' : status === 'REJECTED' ? 'Rejected' : 'Decision',
        state: rank < 3 ? 'upcoming' : 'complete',
      },
    ];
  });

  readonly lastActionedBy = computed(() => {
    const latestAudit = [...(this.application().auditTrail ?? [])].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )[0];

    return latestAudit?.actorName?.trim() || 'Awaiting assignment';
  });

  readonly actionRequiredBy = computed<string | null>(() => {
    const status = this.application().status;
    const actor =
      status === 'SUBMITTED' || status === 'UNDER_REVIEW'
        ? 'BANKER'
        : status === 'DOCS_REQUIRED'
          ? 'CUSTOMER'
          : null;
    if (!actor) return null;

    const user = this.auth.currentUser();
    if (user?.role === actor && user.fullName?.trim()) {
      return `You - ${user.fullName.trim()}`;
    }

    return actor === 'CUSTOMER' ? 'Customer/Applicant' : 'Banker';
  });

  stepClass(state: StepState): string {
    const classes: Record<StepState, string> = {
      complete: 'bg-emerald-100 text-emerald-800',
      current: 'bg-blue-600 text-white',
      upcoming: 'bg-slate-100 text-slate-500',
      skipped: 'bg-slate-200 text-slate-400 line-through',
    };
    return classes[state];
  }

  stepIcon(state: StepState): string {
    const icons: Record<StepState, string> = {
      complete: 'check',
      current: 'schedule',
      upcoming: 'radio_button_unchecked',
      skipped: 'remove',
    };
    return icons[state];
  }
}
