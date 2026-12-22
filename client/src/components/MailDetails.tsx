import {
  PRIORITIES,
  PRIORITY_LABELS,
  REVIEW_REASON_LABELS,
  teamLabel,
  type Correction,
  type Mail,
  type Priority,
  type RaiseReason,
  type Team,
} from '../types';

const dateFormat = new Intl.DateTimeFormat('he-IL', { dateStyle: 'medium', timeStyle: 'short' });

interface Props {
  mail: Mail;
  teams: Team[];
  draft: Correction;
  isDirty: boolean;
  isSaving: boolean;
  saveFailed: boolean;
  onDraftChange: (draft: Correction) => void;
  onSave: () => void;
  onApprove: () => void;
}

export function MailDetails(props: Props) {
  const { mail, teams, draft, isDirty, isSaving, saveFailed, onDraftChange, onSave, onApprove } = props;
  const raiseText = describeRaise(mail);

  return (
    <article className="mail-details">
      <header>
        <h2 dir="auto">{mail.subject || 'ללא נושא'}</h2>
        <p className="mail-meta">
          מאת <bdi>{mail.fromAddress}</bdi> אל <bdi>{mail.toAddress}</bdi> ·{' '}
          <time dateTime={mail.receivedAt}>{dateFormat.format(new Date(mail.receivedAt))}</time>
        </p>
      </header>

      {mail.needsReview && (
        <p className="review-note">
          <strong>דורש בדיקה</strong>
          {mail.reviewReason && `: ${REVIEW_REASON_LABELS[mail.reviewReason]}`}
        </p>
      )}

      <section className="correction" aria-label="תיקון הסיווג">
        <div className="correction-fields">
          <label>
            עדיפות
            <select
              value={draft.priority ?? mail.priority}
              disabled={isSaving}
              onChange={(event) => onDraftChange({ ...draft, priority: event.target.value as Priority })}
            >
              {PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {PRIORITY_LABELS[priority]}
                </option>
              ))}
            </select>
          </label>
          <label>
            צוות
            <select
              value={draft.teamId ?? mail.teamId ?? ''}
              disabled={isSaving}
              onChange={(event) => onDraftChange({ ...draft, teamId: event.target.value || undefined })}
            >
              {mail.teamId === null && <option value="">ללא צוות</option>}
              {teams.map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="primary" disabled={!isDirty || isSaving} onClick={onSave}>
            שמירה
          </button>
          <button type="button" disabled={mail.teamId === null || isDirty || isSaving} onClick={onApprove}>
            אישור ללא שינוי
          </button>
        </div>
        {saveFailed && (
          <p className="error" role="alert">
            השמירה נכשלה. הבחירה שלך נשמרה במסך, אפשר לנסות שוב.
          </p>
        )}
        <OriginalDecision mail={mail} teams={teams} />
        {mail.correctedAt && (
          <p className="mail-meta">נבדק על ידי אדם ב-{dateFormat.format(new Date(mail.correctedAt))}</p>
        )}
      </section>

      <section>
        <h3>תקציר</h3>
        <p dir="auto">{mail.summary || 'אין תקציר'}</p>
        <h3>נימוק</h3>
        {raiseText && mail.priority === mail.aiPriority && <p className="raise-reason">{raiseText}</p>}
        <p dir="auto">{mail.reasoning || 'אין נימוק'}</p>
        {mail.missingDetails.length > 0 && (
          <>
            <h3>פרטים חסרים</h3>
            <ul>
              {mail.missingDetails.map((detail) => (
                <li key={detail} dir="auto">
                  {detail}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section>
        <h3>המייל המקורי</h3>
        <p className="mail-body" dir="auto">
          {mail.body || 'המייל ריק'}
        </p>
      </section>
    </article>
  );
}

function OriginalDecision({ mail, teams }: { mail: Mail; teams: Team[] }) {
  if (mail.aiPriority === null) return <p className="ai-decision">לא התקבלה החלטת AI</p>;

  const raiseText = describeRaise(mail);
  const wasChanged = mail.aiPriority !== mail.priority || mail.aiTeamId !== mail.teamId;
  if (!wasChanged) return null;

  return (
    <p className="ai-decision">
      החלטת ה-AI המקורית: {PRIORITY_LABELS[mail.aiPriority]} · {teamLabel(teams, mail.aiTeamId)}
      {raiseText && mail.priority !== mail.aiPriority && ` (${raiseText})`}
    </p>
  );
}

/** Uses aiPriority, the priority the rule raised to, which a human correction never changes. */
function describeRaise({ raisedBy, aiPriority, claimedAmountIls }: Mail): string | null {
  if (raisedBy === null || aiPriority === null) return null;

  const reasons: Record<RaiseReason, string> = {
    INJURY: 'יש נפגעים',
    ONGOING_DAMAGE: 'הנזק עדיין נמשך',
    HIGH_AMOUNT: `סכום התביעה ${claimedAmountIls?.toLocaleString('he-IL')} ₪`,
  };
  return `הועלה ל${PRIORITY_LABELS[aiPriority]}: ${reasons[raisedBy]}`;
}
