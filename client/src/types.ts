export type Priority = 'URGENT' | 'NORMAL' | 'LOW';

export type ReviewReason =
  | 'PENDING'
  | 'LLM_FAILED'
  | 'NO_TEAM'
  | 'MULTIPLE_TEAMS'
  | 'UNCERTAIN'
  | 'TOO_LONG';

export type RaiseReason = 'INJURY' | 'ONGOING_DAMAGE' | 'HIGH_AMOUNT';

export interface Team {
  id: string;
  name: string;
}

export interface Mail {
  id: string;
  fromAddress: string;
  toAddress: string;
  subject: string;
  body: string;
  receivedAt: string;
  priority: Priority;
  teamId: string | null;
  needsReview: boolean;
  reviewReason: ReviewReason | null;
  summary: string | null;
  reasoning: string | null;
  missingDetails: string[];
  claimedAmountIls: number | null;
  aiPriority: Priority | null;
  aiTeamId: string | null;
  raisedBy: RaiseReason | null;
  correctedAt: string | null;
}

export interface Filters {
  priority: Priority | '';
  teamId: string;
  onlyNeedsReview: boolean;
}

/** Only the fields the user changed. */
export interface Correction {
  priority?: Priority;
  teamId?: string;
}

export const PRIORITIES: Priority[] = ['URGENT', 'NORMAL', 'LOW'];

export const PRIORITY_LABELS: Record<Priority, string> = {
  URGENT: 'דחוף',
  NORMAL: 'רגיל',
  LOW: 'נמוך',
};

export const REVIEW_REASON_LABELS: Record<ReviewReason, string> = {
  PENDING: 'הסיווג עדיין לא הסתיים',
  LLM_FAILED: 'הסיווג האוטומטי נכשל',
  NO_TEAM: 'לא נמצא צוות מתאים',
  MULTIPLE_TEAMS: 'יותר מצוות אחד מתאים',
  UNCERTAIN: 'רמת הדחיפות אינה ודאית',
  TOO_LONG: 'המייל ארוך מאוד ורק תחילתו סווגה',
};

export function teamLabel(teams: Team[], teamId: string | null): string {
  if (teamId === null) return 'ללא צוות';
  return teams.find((team) => team.id === teamId)?.name ?? 'צוות לא מוכר';
}
