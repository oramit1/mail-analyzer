import type { Classification, Classifier, ClassifierMail, ClassifierTeam } from './classifier';

const TEAM_KEYWORDS: Record<string, string[]> = {
  Car: ['רכב', 'מכונית', 'תאונה', 'תאונת'],
  'Home and property': ['תקרה', 'שריפה', 'הצפה', 'פריצה', 'דירה', 'מטבח'],
  'Health and injury': ['נפצע', 'פציעה', 'בית חולים', 'בית החולים', 'אושפז', 'אשפוז'],
  Travel: ['טיסה', 'שדה התעופה', 'מזווד', 'חופשה'],
  'Customer service': ['סטטוס', 'מה מצב התביעה', 'מסמכים'],
};
const INJURY_KEYWORDS = TEAM_KEYWORDS['Health and injury'];
const ONGOING_KEYWORDS = ['ממש עכשיו', 'ברגע זה', 'עדיין נוזל'];
const AMOUNT_PATTERN = /(\d[\d,]*)\s*(?:₪|ש"ח|ש״ח|שקל)/;

/** Keyword classifier for the demo. Only the listed Hebrew words are recognized. */
export class FakeClassifier implements Classifier {
  async classify(mail: ClassifierMail, teams: ClassifierTeam[]): Promise<Classification> {
    if (mail.subject.includes('[FAIL]')) throw new Error('Fake classifier failure');

    const text = `${mail.subject}\n${mail.body}`;
    const hasAny = (keywords: string[]) => keywords.some((keyword) => text.includes(keyword));

    const teamCandidates = teams
      .map((team) => team.name)
      .filter((name) => hasAny(TEAM_KEYWORDS[name] ?? []));
    const isUnclear = teamCandidates.length === 0;
    const isGeneralRequest = teamCandidates.length === 1 && teamCandidates[0] === 'Customer service';
    const amount = AMOUNT_PATTERN.exec(text);

    return {
      // Injury and ongoing damage are reported as facts only. decide.ts turns them into URGENT.
      priority: isUnclear ? 'URGENT' : isGeneralRequest ? 'LOW' : 'NORMAL',
      priorityUncertain: isUnclear,
      hasInjury: hasAny(INJURY_KEYWORDS),
      damageOngoing: hasAny(ONGOING_KEYWORDS),
      claimedAmountIls: amount ? Number(amount[1].replaceAll(',', '')) : null,
      teamCandidates,
      missingDetails: text.includes('פוליסה') ? [] : ['מספר פוליסה'],
      summary: (mail.body.trim() || mail.subject).slice(0, 150),
      reasoning: isUnclear
        ? 'לא נמצאו מילות מפתח מוכרות.'
        : `נמצאו מילות מפתח של: ${teamCandidates.join(', ')}.`,
    };
  }
}
