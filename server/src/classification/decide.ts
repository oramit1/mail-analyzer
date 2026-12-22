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

export interface DecisionContext {
  teams: { id: string; name: string }[];
  highAmountIls: number;
  bodyTruncated: boolean;
}

export interface Decision {
  priority: Priority;
  teamId: string | null;
  needsReview: boolean;
  reviewReason: ReviewReason | null;
}

export function decide(facts: Classification, context: DecisionContext): Decision {
  // Starting from the known teams drops invented names and repeated candidates.
  const matchingTeams = context.teams.filter((team) => facts.teamCandidates.includes(team.name));
  const reviewReason = findReviewReason(matchingTeams.length, facts, context);

  return {
    priority: decidePriority(facts, context.highAmountIls),
    teamId: matchingTeams.length === 1 ? matchingTeams[0].id : null,
    needsReview: reviewReason !== null,
    reviewReason,
  };
}

function decidePriority(facts: Classification, highAmountIls: number): Priority {
  if (facts.hasInjury || facts.damageOngoing) return 'URGENT';

  const isHighAmount = facts.claimedAmountIls !== null && facts.claimedAmountIls > highAmountIls;
  return isHighAmount ? raise(facts.priority) : facts.priority;
}

function raise(priority: Priority): Priority {
  return priority === 'LOW' ? 'NORMAL' : 'URGENT';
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
