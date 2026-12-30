import { t } from '../../lib/i18n';
import { useCallback, useEffect, useState } from 'react';
import { BarChart3, Plus, Trash2, X } from 'lucide-react';
import { IconTile } from '../Assets';
import { useConfirm } from '../ConfirmDialog';
import { createPoll, deletePoll, isPollOpen, listUnitPolls, voteOnPoll, type Poll } from '../../lib/polls';
import { haptic } from '../../lib/motion';
import { ui } from '../../lib/ui';

interface UnitPollsProps {
  unitId: string;
  isMember: boolean;
  isAdmin: boolean;
}

const CLOSE_CHOICES = [
  { label: 'No end date', hours: 0 },
  { label: '1 day', hours: 24 },
  { label: '3 days', hours: 72 },
  { label: '7 days', hours: 168 },
];

/** Quick polls for a unit. Hidden until the polls tables exist, and when there is nothing to show. */
export function UnitPolls({ unitId, isMember, isAdmin }: UnitPollsProps) {
  const [polls, setPolls] = useState<Poll[] | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [composing, setComposing] = useState(false);
  const confirm = useConfirm();

  const load = useCallback(async () => {
    setPolls(await listUnitPolls(unitId));
  }, [unitId]);

  useEffect(() => {
    let alive = true;
    void listUnitPolls(unitId).then((rows) => {
      if (alive) setPolls(rows);
    });
    return () => {
      alive = false;
    };
  }, [unitId]);

  const vote = async (poll: Poll, optionId: string) => {
    if (poll.my_vote === optionId) return;
    setError(null);
    // Show the vote at once, then confirm with the server.
    setPolls((prev) =>
      (prev ?? []).map((p) =>
        p.id !== poll.id
          ? p
          : {
              ...p,
              my_vote: optionId,
              total_votes: p.total_votes + (p.my_vote ? 0 : 1),
              options: p.options.map((o) => ({
                ...o,
                votes: o.votes + (o.id === optionId ? 1 : 0) - (o.id === p.my_vote ? 1 : 0),
              })),
            },
      ),
    );
    haptic(10);
    try {
      await voteOnPoll(poll.id, optionId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your vote.');
      void load();
    }
  };

  const remove = async (poll: Poll) => {
    const ok = await confirm({
      title: 'Delete this poll?',
      message: 'The poll and all its votes will be removed.',
      confirmLabel: 'Delete poll',
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await deletePoll(poll.id);
      setPolls((prev) => (prev ?? []).filter((p) => p.id !== poll.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete the poll.');
    }
  };

  if (polls === undefined || polls === null) return null;
  if (polls.length === 0 && !isAdmin) return null;

  return (
    <section className={ui.panel} aria-labelledby="polls-heading">
      <div className={`flex flex-wrap items-center justify-between gap-2 ${ui.sectionHeader}`}>
        <h2 id="polls-heading" className="flex items-center gap-2.5 text-xl font-bold text-ssf-ink">
          <IconTile icon={BarChart3} />
          {t('Polls')}
        </h2>
        {isAdmin && !composing && (
          <button type="button" onClick={() => setComposing(true)} className={`${ui.btnSecondary} text-xs`}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t('New poll')}
          </button>
        )}
      </div>

      {composing && (
        <Composer
          onCancel={() => setComposing(false)}
          onCreate={async (q, opts, hours) => {
            const closes = hours > 0 ? new Date(Date.now() + hours * 3_600_000).toISOString() : null;
            await createPoll(unitId, q, opts, closes);
            setComposing(false);
            await load();
          }}
        />
      )}

      {error && (
        <p role="alert" className="mt-3 text-xs font-medium text-ssf-danger">
          {error}
        </p>
      )}

      {polls.length === 0 && !composing ? (
        <p className="mt-3 text-sm text-ssf-muted">No polls yet. Ask your unit a quick question.</p>
      ) : (
        <ul className="mt-4 space-y-5">
          {polls.map((poll) => {
            const open = isPollOpen(poll);
            const canVote = isMember && open;
            const showResults = Boolean(poll.my_vote) || !canVote;
            return (
              <li key={poll.id} className="rounded-2xl border border-ssf-border bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 break-words text-[15px] font-bold text-ssf-ink">{poll.question}</p>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => void remove(poll)}
                      aria-label="Delete this poll"
                      className="-mr-2 -mt-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ssf-muted hover:bg-ssf-danger-bg hover:text-ssf-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ssf-green"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
                <ul className="mt-3 space-y-2">
                  {poll.options.map((o) => {
                    const pct = poll.total_votes > 0 ? Math.round((o.votes / poll.total_votes) * 100) : 0;
                    const mine = poll.my_vote === o.id;
                    return (
                      <li key={o.id}>
                        <button
                          type="button"
                          disabled={!canVote}
                          onClick={() => void vote(poll, o.id)}
                          aria-pressed={mine}
                          className={`relative flex min-h-[44px] w-full items-center justify-between gap-3 overflow-hidden rounded-xl border px-3.5 py-2 text-left text-sm transition-colors disabled:cursor-default ${
                            mine ? 'border-ssf-green bg-ssf-green-tint font-semibold text-ssf-ink' : 'border-ssf-border bg-white text-ssf-ink'
                          } ${canVote ? 'hover:border-ssf-green/60' : ''}`}
                        >
                          {showResults && (
                            <span
                              aria-hidden="true"
                              className="absolute inset-y-0 left-0 origin-left bg-ssf-green/15 transition-transform duration-500 ease-out motion-reduce:transition-none"
                              style={{ width: '100%', transform: `scaleX(${pct / 100})` }}
                            />
                          )}
                          <span className="relative min-w-0 break-words">{o.label}</span>
                          {showResults && (
                            <span className="relative shrink-0 text-xs font-bold tabular-nums text-ssf-ink">{pct}%</span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-2.5 text-xs text-ssf-muted">
                  {poll.total_votes} {poll.total_votes === 1 ? 'vote' : 'votes'}
                  {poll.closes_at ? (open ? ` · closes ${new Date(poll.closes_at).toLocaleDateString()}` : ' · closed') : ''}
                  {!isMember && open ? ' · only unit members can vote' : ''}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function Composer({
  onCancel,
  onCreate,
}: {
  onCancel: () => void;
  onCreate: (question: string, options: string[], hours: number) => Promise<void>;
}) {
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [hours, setHours] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filled = options.map((o) => o.trim()).filter(Boolean);
  const valid = question.trim().length >= 3 && filled.length >= 2;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    setError(null);
    try {
      await onCreate(question.trim(), filled, hours);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the poll.');
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-4 space-y-3 rounded-2xl border border-ssf-border bg-ssf-subtle p-4">
      <div>
        <label htmlFor="poll-question" className={ui.label}>
          {t('Question')}
        </label>
        <input
          id="poll-question"
          type="text"
          maxLength={200}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Which day suits the next meeting?"
          className={ui.input}
        />
      </div>
      <div className="space-y-2">
        <p className={ui.label}>Options (2 to 6)</p>
        {options.map((o, i) => (
          <div key={i} className="flex items-center gap-2">
            <input
              type="text"
              maxLength={80}
              aria-label={`Option ${i + 1}`}
              value={o}
              onChange={(e) => setOptions((prev) => prev.map((x, j) => (j === i ? e.target.value : x)))}
              placeholder={`Option ${i + 1}`}
              className={ui.input}
            />
            {options.length > 2 && (
              <button
                type="button"
                onClick={() => setOptions((prev) => prev.filter((_, j) => j !== i))}
                aria-label={`Remove option ${i + 1}`}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ssf-muted hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ssf-green"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        ))}
        {options.length < 6 && (
          <button
            type="button"
            onClick={() => setOptions((prev) => [...prev, ''])}
            className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-ssf-green hover:underline"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t('Add option')}
          </button>
        )}
      </div>
      <div>
        <label htmlFor="poll-closes" className={ui.label}>
          Closes after
        </label>
        <select id="poll-closes" value={hours} onChange={(e) => setHours(Number(e.target.value))} className={ui.input}>
          {CLOSE_CHOICES.map((c) => (
            <option key={c.hours} value={c.hours}>
              {c.label}
            </option>
          ))}
        </select>
      </div>
      {error && (
        <p role="alert" className="text-xs font-medium text-ssf-danger">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={!valid || busy} className={`${ui.btnPrimary} text-xs`}>
          {busy ? 'Creating...' : 'Post poll'}
        </button>
        <button type="button" onClick={onCancel} className={`${ui.btnSecondary} text-xs`}>
          {t('Cancel')}
        </button>
      </div>
    </form>
  );
}
