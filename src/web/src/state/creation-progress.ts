import { useEffect, useRef, useState } from 'react';
import { fetchWorktreeProgress } from '../api/panes.js';
import type { SetupLogLine, SetupProgress } from '../../../core/api-types.js';

/**
 * A draft session being created (New worktree's Create): what the server's setup says it is doing
 * (`core/worktree/setup-progress.ts`, asked for under the form's own `opId`), shown on the draft's rail row.
 * A big group takes half a minute and more (a fetch, pull and `worktree add` per repo), so the row has a bar.
 */

/** What the draft's row is told while its Create is under way: which project and branch, and what the setup says so far. */
export interface CreationState {
  target: string;
  branch: string;
  progress: Partial<SetupProgress> | null;
}

export const CREATION_POLL_MS = 400;

/** The row's name: "mobile · feat/csv-export"; the project alone when it has no branch (its own checkout). Pure. */
export function creationTitle(c: Pick<CreationState, 'target' | 'branch'>): string {
  return c.branch ? `${c.target} · ${c.branch}` : c.target;
}

/** The headline under the name: "Creating worktree for api (3 of 12 done)"; no count before a repo's turn has come; `initializing…` before anything is said. Pure. */
export function progressLabel(p: Partial<SetupProgress> | null): string {
  const text = p?.text?.trim() || 'initializing…';
  return p?.total && p.total > 1 && p.done !== undefined ? `${text} (${p.done} of ${p.total} done)` : text;
}

/** The mark before a log line: a repo starting, something finished, a problem, or nothing. Pure. */
export function logMark(kind: SetupLogLine['kind']): string {
  return kind === 'done' ? '✓' : kind === 'step' ? '▸' : kind === 'warn' ? '!' : '·';
}

/**
 * How far along, 0 to 1, for the bar: each repo whose worktree is made is 1/N (10 repos: 10% each). Null when it can't be
 * told (a single repo, or before the first repo's turn: the fetch and the preparing), and the bar then just moves. Pure.
 */
export function creationFraction(p: Partial<SetupProgress> | null): number | null {
  if (!p?.total || p.total < 2 || p.done === undefined) return null;
  return Math.min(1, p.done / p.total);
}

/** What a creation under `opId` is doing, asked every `pollMs` while `opId` is set (null: not creating, nothing asked). */
export function useCreationProgress(
  opId: string | null,
  load: typeof fetchWorktreeProgress = fetchWorktreeProgress,
  pollMs = CREATION_POLL_MS,
): Partial<SetupProgress> | null {
  const [state, setState] = useState<{ opId: string; progress: Partial<SetupProgress> } | null>(null);
  const loadRef = useRef(load);
  loadRef.current = load;
  useEffect(() => {
    if (!opId) return;
    let live = true;
    const timer = setInterval(() => {
      loadRef.current(opId).then(
        (progress) => live && setState({ opId, progress }),
        () => {
          /* no answer: the row keeps what it had */
        },
      );
    }, pollMs);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [opId, pollMs]);
  // Only what was said for this creation: an earlier one's last answer is not this one's.
  return opId && state?.opId === opId ? state.progress : null;
}
