import { useCallback, useEffect, useRef, useState } from 'react';
import { correctMail, fetchMails, fetchTeams } from './api';
import { MailDetails } from './components/MailDetails';
import { MailList } from './components/MailList';
import {
  PRIORITIES,
  PRIORITY_LABELS,
  type Correction,
  type Filters,
  type Mail,
  type Priority,
  type Team,
} from './types';

const REFRESH_MS = 5_000;

export function App() {
  const [filters, setFilters] = useState<Filters>({ priority: '', teamId: '', onlyNeedsReview: false });
  const [mails, setMails] = useState<Mail[] | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loadFailed, setLoadFailed] = useState(false);
  const [selected, setSelected] = useState<Mail | null>(null);
  const [draft, setDraft] = useState<Correction>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const latestLoad = useRef(0);

  const load = useCallback(async () => {
    // Only the newest request may update the screen, so a slow one cannot undo a save or a filter.
    const loadId = ++latestLoad.current;
    try {
      const [newMails, newTeams] = await Promise.all([fetchMails(filters), fetchTeams()]);
      if (loadId !== latestLoad.current) return;
      setMails(newMails);
      setTeams(newTeams);
      setSelected((current) => newMails.find((mail) => mail.id === current?.id) ?? current);
      setLoadFailed(false);
    } catch {
      if (loadId === latestLoad.current) setLoadFailed(true);
    }
  }, [filters]);

  useEffect(() => {
    let isActive = true;
    let timer: number | undefined;
    // The next refresh is scheduled only after the previous one ended.
    const refresh = async () => {
      await load();
      if (isActive) timer = window.setTimeout(refresh, REFRESH_MS);
    };
    void refresh();
    return () => {
      isActive = false;
      window.clearTimeout(timer);
    };
  }, [load]);

  const isDirty =
    selected !== null &&
    ((draft.priority !== undefined && draft.priority !== selected.priority) ||
      (draft.teamId !== undefined && draft.teamId !== selected.teamId));

  function canLeaveDraft(): boolean {
    if (isSaving) return false;
    return !isDirty || window.confirm('יש שינויים שלא נשמרו. להמשיך בלי לשמור?');
  }

  function openMail(mail: Mail | null) {
    setSelected(mail);
    setDraft({});
    setSaveFailed(false);
  }

  function selectMail(mail: Mail) {
    if (mail.id !== selected?.id && canLeaveDraft()) openMail(mail);
  }

  function changeFilters(change: Partial<Filters>) {
    if (!canLeaveDraft()) return;
    openMail(null);
    setMails(null);
    setFilters({ ...filters, ...change });
  }

  async function submit(mail: Mail, correction: Correction) {
    setIsSaving(true);
    setSaveFailed(false);
    try {
      openMail(await correctMail(mail.id, correction));
      void load();
    } catch {
      setSaveFailed(true);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="app">
      <header className="toolbar">
        <h1>מיון פניות</h1>
        <label>
          עדיפות
          <select
            value={filters.priority}
            onChange={(event) => changeFilters({ priority: event.target.value as Priority | '' })}
          >
            <option value="">הכול</option>
            {PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {PRIORITY_LABELS[priority]}
              </option>
            ))}
          </select>
        </label>
        <label>
          צוות
          <select value={filters.teamId} onChange={(event) => changeFilters({ teamId: event.target.value })}>
            <option value="">הכול</option>
            {teams.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            checked={filters.onlyNeedsReview}
            onChange={(event) => changeFilters({ onlyNeedsReview: event.target.checked })}
          />
          רק מה שדורש בדיקה
        </label>
        {loadFailed && (
          <p className="error" role="alert">
            אין חיבור לשרת. {mails && 'ייתכן שהרשימה אינה מעודכנת. '}מנסים שוב...
          </p>
        )}
      </header>

      <main className="panes">
        <section className="list-pane" aria-label="רשימת מיילים">
          {mails && <MailList mails={mails} teams={teams} selectedId={selected?.id} onSelect={selectMail} />}
          {!mails && !loadFailed && <p className="placeholder">טוען מיילים...</p>}
        </section>
        <section className="details-pane" aria-label="פרטי המייל">
          {selected ? (
            <MailDetails
              key={selected.id}
              mail={selected}
              teams={teams}
              draft={draft}
              isDirty={isDirty}
              isSaving={isSaving}
              saveFailed={saveFailed}
              onDraftChange={setDraft}
              onSave={() => void submit(selected, draft)}
              onApprove={() =>
                void submit(selected, { priority: selected.priority, teamId: selected.teamId ?? undefined })
              }
            />
          ) : (
            <p className="placeholder">בחרו מייל מהרשימה</p>
          )}
        </section>
      </main>
    </div>
  );
}
