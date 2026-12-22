import type { Classification, Priority } from './classifier';

export const REVIEW_REASONS = [
  'PENDING',
  'LLM_FAILED',
  'NO_TEAM',
  'MULTIPLE_TEAMS',
  'UNCERTAIN',
  'TOO_LONG',
] as const;
export type ReviewReason = (typeof REVIEW_REASONS)[number];

/** The rule that raised the priority above the model's choice. */
export const RAISE_REASONS = ['INJURY', 'ONGOING_DAMAGE', 'HIGH_AMOUNT'] as const;
export type RaiseReason = (typeof RAISE_REASONS)[number];

export interface DecisionContext {
  teams: { id: string; name: string }[];
  highAmountIls: number;
  bodyTruncated: boolean;
}

export interface Decision {
  priority: Priority;
  raisedBy: RaiseReason | null;
  teamId: string | null;
  needsReview: boolean;
  reviewReason: ReviewReason | null;
}

export function decide(facts: Classification, context: DecisionContext): Decision {
  // Starting from the known teams drops invented names and repeated candidates.
  const matchingTeams = context.teams.filter((team) => facts.teamCandidates.includes(team.name));
  const reviewReason = findReviewReason(matchingTeams.length, facts, context);

  return {
    ...decidePriority(facts, context.highAmountIls),
    teamId: matchingTeams.length === 1 ? matchingTeams[0].id : null,
    needsReview: reviewReason !== null,
    reviewReason,
  };
}

function decidePriority(facts: Classification, highAmountIls: number): Pick<Decision, 'priority' | 'raisedBy'> {
  // No rule can raise URGENT any further.
  if (facts.priority === 'URGENT') return { priority: 'URGENT', raisedBy: null };
  if (facts.hasInjury) return { priority: 'URGENT', raisedBy: 'INJURY' };
  if (facts.damageOngoing) return { priority: 'URGENT', raisedBy: 'ONGOING_DAMAGE' };

  if (facts.claimedAmountIls !== null && facts.claimedAmountIls > highAmountIls) {
    return { priority: facts.priority === 'LOW' ? 'NORMAL' : 'URGENT', raisedBy: 'HIGH_AMOUNT' };
  }
  return { priority: facts.priority, raisedBy: null };
}

function findReviewReason(
  teamCount: number,
  facts: Classification,
  context: DecisionContext,
): ReviewReason | null {
  if (teamCount === 0) return 'NO_TEAM';
  if (teamCount > 1) return 'MULTIPLE_TEAMS';
  if (facts.priorityUncertain) return 'UNCERTAIN';
  if (context.bodyTruncated) return 'TOO_LONG';
  return null;
}
