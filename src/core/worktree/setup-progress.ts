/**
 * What setting a worktree up is doing right now, for the New worktree dialog
 * to show while a big group takes a while (one fetch, pull and `worktree add`
 * per repo). work web runs the setup as `work tree … --setup-only` in a child
 * process (setup-child.ts); that child's reports arrive here, line by line,
 * and the dialog asks for the latest (GET /api/worktrees/progress).
 */

import path from 'node:path';
import type { SetupLogLine, SetupProgress } from '../api-types.js';

export type { SetupProgress };

/** A repo starting: core reports `[alias] (folder):` as a step (setupGroupWorktree). */
const REPO_STEP = /^\[([^\]]+)\] \(/;
const FETCHING = /^Fetching (\d+) repos/;
const CREATING = /^Creating (group worktree|session folder): (.+)$/;
const CREATED_WORKTREE = /^Created worktree: (.+)$/;
const DONE = /^(Fetched |Created new branch|Using existing|Tracking remote|Copied |.* imports \d+ repo)/;
const WARN = /^(Could not|Warning|Rolling back|Failed|⚠)/;
/** Lines that tell nothing: where the folder is (the headline says which), the child's last line for the parent. */
const SKIP = /^(Directory: |work-setup-warnings |Worktree path: |Dev-server port: |Branch: )/;
const LOG_KEPT = 80;

/**
 * Reads a child's stdout as it arrives (chunks end anywhere) and keeps the
 * progress it tells, and everything said so far as a log (a quick step is
 * never lost between two asks). `aliases` are the project's repos in the
 * order they are made (a group's).
 */
export class SetupProgressTracker {
  private partial = '';
  private text: string;
  private current: string | undefined;
  private finished = 0;
  private log: SetupLogLine[] = [];
  private readonly aliases: string[];

  constructor(aliases: string[] = []) {
    this.aliases = aliases;
    this.text = aliases.length > 1 ? `Preparing ${aliases.length} repos` : 'Setting up';
  }

  feed(chunk: string): void {
    const lines = (this.partial + chunk).split(/\r?\n/);
    this.partial = lines.pop() ?? '';
    for (const raw of lines) this.line(raw.trim());
  }

  private add(kind: SetupLogLine['kind'], text: string): void {
    this.log.push({ kind, text });
    if (this.log.length > LOG_KEPT * 2) this.log = this.log.slice(-LOG_KEPT);
  }

  private line(line: string): void {
    if (!line || SKIP.test(line)) return;
    const repo = REPO_STEP.exec(line);
    if (repo) {
      if (this.current) this.finished++;
      this.current = repo[1];
      this.text = `Creating worktree for ${repo[1]}`;
      this.add('step', repo[1]);
      return;
    }
    const creating = CREATING.exec(line);
    if (creating) {
      this.text = `Creating ${creating[1]} ${creating[2]}`;
      this.add('info', this.text);
      return;
    }
    const fetching = FETCHING.exec(line);
    if (fetching) {
      this.text = `Fetching ${fetching[1]} repos from their remotes`;
      this.add('info', this.text);
      return;
    }
    const made = CREATED_WORKTREE.exec(line);
    if (made) return this.add('done', `Created worktree ${path.basename(made[1])}`);
    this.add(DONE.test(line) ? 'done' : WARN.test(line) ? 'warn' : 'info', line);
  }

  progress(): SetupProgress {
    const group = this.aliases.length > 1;
    return {
      text: this.text,
      log: this.log.slice(-LOG_KEPT),
      ...(group
        ? {
            done: this.finished,
            total: Math.max(this.aliases.length, this.finished + (this.current ? 1 : 0)),
            ...(this.current ? { current: this.current } : {}),
          }
        : {}),
    };
  }
}

/**
 * The creations in flight, by the id the dialog sent with its request. In
 * memory: a progress is only worth anything while its request is open.
 */
export class SetupProgressBoard {
  private runs = new Map<string, SetupProgressTracker>();

  /** Start following `id`; the returned function takes the child's output. */
  start(id: string, aliases?: string[]): (chunk: string) => void {
    const tracker = new SetupProgressTracker(aliases);
    this.runs.set(id, tracker);
    return (chunk) => tracker.feed(chunk);
  }

  get(id: string): SetupProgress | null {
    return this.runs.get(id)?.progress() ?? null;
  }

  finish(id: string): void {
    this.runs.delete(id);
  }
}
