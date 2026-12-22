import { PRIORITY_LABELS, teamLabel, type Mail, type Team } from '../types';

const timeFormat = new Intl.DateTimeFormat('he-IL', {
  day: 'numeric',
  month: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

interface Props {
  mails: Mail[];
  teams: Team[];
  selectedId: string | undefined;
  onSelect: (mail: Mail) => void;
}

export function MailList({ mails, teams, selectedId, onSelect }: Props) {
  if (mails.length === 0) return <p className="placeholder">אין מיילים להצגה</p>;

  return (
    <ul className="mail-list">
      {mails.map((mail) => (
        <li key={mail.id}>
          <button
            type="button"
            className={`mail-row priority-${mail.priority}`}
            aria-current={mail.id === selectedId}
            onClick={() => onSelect(mail)}
          >
            <span className="mail-row-top">
              <span className={`badge priority-${mail.priority}`}>{PRIORITY_LABELS[mail.priority]}</span>
              <span className="mail-team">{teamLabel(teams, mail.teamId)}</span>
              {mail.needsReview && <span className="review-mark">דורש בדיקה</span>}
              <time dateTime={mail.receivedAt}>{timeFormat.format(new Date(mail.receivedAt))}</time>
            </span>
            <span className="mail-subject" dir="auto">
              {mail.subject || 'ללא נושא'}
            </span>
            {mail.summary && (
              <span className="mail-summary" dir="auto">
                {mail.summary}
              </span>
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}
