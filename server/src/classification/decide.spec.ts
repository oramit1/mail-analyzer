import type { Classification } from './classifier';
import { decide, type DecisionContext } from './decide';

const context: DecisionContext = {
  teams: [
    { id: 'car-id', name: 'רכב' },
    { id: 'health-id', name: 'בריאות ופציעות' },
  ],
  highAmountIls: 50_000,
  bodyTruncated: false,
};

function facts(overrides: Partial<Classification> = {}): Classification {
  return {
    priority: 'NORMAL',
    priorityUncertain: false,
    hasInjury: false,
    damageOngoing: false,
    claimedAmountIls: null,
    teamCandidates: ['רכב'],
    missingDetails: [],
    summary: '',
    reasoning: '',
    ...overrides,
  };
}

describe('decide', () => {
  it('assigns the team without review in a clear case', () => {
    expect(decide(facts(), context)).toEqual({
      priority: 'NORMAL',
      raisedBy: null,
      teamId: 'car-id',
      needsReview: false,
      reviewReason: null,
    });
  });

  it.each([{ hasInjury: true }, { damageOngoing: true }])(
    'is URGENT for %p even when the model says LOW',
    (fact) => {
      expect(decide(facts({ priority: 'LOW', ...fact }), context).priority).toBe('URGENT');
    },
  );

  it('sends two teams to review, assigns none and keeps the priority', () => {
    const result = decide(facts({ teamCandidates: ['רכב', 'בריאות ופציעות'] }), context);
    expect(result).toEqual({
      priority: 'NORMAL',
      raisedBy: null,
      teamId: null,
      needsReview: true,
      reviewReason: 'MULTIPLE_TEAMS',
    });
  });

  it('sends an unknown team to review', () => {
    const result = decide(facts({ teamCandidates: ['Pets'] }), context);
    expect(result).toMatchObject({ teamId: null, needsReview: true, reviewReason: 'NO_TEAM' });
  });

  it('drops an unknown team and keeps the known one', () => {
    const result = decide(facts({ teamCandidates: ['Pets', 'רכב'] }), context);
    expect(result).toMatchObject({ teamId: 'car-id', needsReview: false });
  });

  it.each([
    ['LOW', 'NORMAL'],
    ['NORMAL', 'URGENT'],
    ['URGENT', 'URGENT'],
  ] as const)('raises %s to %s above the amount threshold', (priority, expected) => {
    expect(decide(facts({ priority, claimedAmountIls: 50_001 }), context).priority).toBe(expected);
  });

  it('does not raise the priority at exactly the threshold', () => {
    expect(decide(facts({ claimedAmountIls: 50_000 }), context).priority).toBe('NORMAL');
  });

  it('sends an uncertain priority to review and keeps the team', () => {
    const result = decide(facts({ priorityUncertain: true }), context);
    expect(result).toMatchObject({ teamId: 'car-id', needsReview: true, reviewReason: 'UNCERTAIN' });
  });

  it('sends a truncated body to review', () => {
    const result = decide(facts(), { ...context, bodyTruncated: true });
    expect(result).toMatchObject({ needsReview: true, reviewReason: 'TOO_LONG' });
  });

  it('keeps the first review reason when several apply', () => {
    const result = decide(facts({ teamCandidates: [], priorityUncertain: true }), {
      ...context,
      bodyTruncated: true,
    });
    expect(result.reviewReason).toBe('NO_TEAM');
  });

  describe('raisedBy', () => {
    it.each([
      ['HIGH_AMOUNT', { claimedAmountIls: 80_000 }],
      ['INJURY', { hasInjury: true }],
      ['ONGOING_DAMAGE', { damageOngoing: true }],
      ['INJURY', { hasInjury: true, damageOngoing: true }],
    ] as const)('is %s for %p', (raisedBy, overrides) => {
      expect(decide(facts(overrides), context)).toMatchObject({ priority: 'URGENT', raisedBy });
    });

    it('is null when no rule applies', () => {
      expect(decide(facts(), context).raisedBy).toBeNull();
    });

    it.each([{ hasInjury: true }, { damageOngoing: true }, { claimedAmountIls: 80_000 }])(
      'is null for %p when the model already chose URGENT',
      (overrides) => {
        const result = decide(facts({ priority: 'URGENT', ...overrides }), context);
        expect(result).toMatchObject({ priority: 'URGENT', raisedBy: null });
      },
    );
  });
});
