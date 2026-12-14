import { describe, expect, it } from 'vitest';
import { SetupProgressBoard, SetupProgressTracker } from '../../../src/core/worktree/setup-progress.js';

const ALIASES = ['api', 'web', 'docs'];

describe('SetupProgressTracker', () => {
  it('names what it is doing before any repo starts, with no count; a single repo has no bar', () => {
    expect(new SetupProgressTracker().progress()).toEqual({ text: 'Setting up', log: [] });
    expect(new SetupProgressTracker(['api']).progress()).toEqual({ text: 'Setting up', log: [] });
    expect(new SetupProgressTracker(ALIASES).progress()).toEqual({ text: 'Preparing 3 repos', done: 0, total: 3, log: [] });
  });

  it('keeps every step in a log, so a quick one is never lost between two asks', () => {
    const t = new SetupProgressTracker(ALIASES);
    t.feed('Creating group worktree: big/feat/x\nDirectory: /w/big\n\nFetching 3 repos…\n');
    t.feed('  Fetched web (1 of 3)\n  Could not fetch docs (2 of 3): it will fetch for itself\n  Fetched api (3 of 3)\n');
    t.feed('[api] (api-repo):\n  Pulling latest changes for main repo (on main)...\n  Created new branch feat/x from main\n');
    t.feed('  Created worktree: /w/big/feat-x/api-repo\n[web] (web-repo):\n');
    expect(t.progress()).toEqual({
      text: 'Creating worktree for web',
      current: 'web',
      done: 1,
      total: 3,
      log: [
        { kind: 'info', text: 'Creating group worktree big/feat/x' },
        { kind: 'info', text: 'Fetching 3 repos from their remotes' },
        { kind: 'done', text: 'Fetched web (1 of 3)' },
        { kind: 'warn', text: 'Could not fetch docs (2 of 3): it will fetch for itself' },
        { kind: 'done', text: 'Fetched api (3 of 3)' },
        { kind: 'step', text: 'api' },
        { kind: 'info', text: 'Pulling latest changes for main repo (on main)...' },
        { kind: 'done', text: 'Created new branch feat/x from main' },
        { kind: 'done', text: 'Created worktree api-repo' },
        { kind: 'step', text: 'web' },
      ],
    });
  });

  it('reads a line that arrives in pieces, and leaves out what tells nothing', () => {
    const t = new SetupProgressTracker(ALIASES);
    t.feed('[ap');
    expect(t.progress().current).toBeUndefined();
    t.feed('i] (api-repo):\n');
    expect(t.progress().text).toBe('Creating worktree for api');
    t.feed('work-setup-warnings []\nWorktree path: /x\n');
    expect(t.progress().log).toEqual([{ kind: 'step', text: 'api' }]);
  });

  it('a repo the project does not list still counts; the log keeps only the latest lines', () => {
    const t = new SetupProgressTracker(['a', 'b']);
    t.feed('[a] (a):\n[b] (b):\n[c] (c):\n');
    expect(t.progress()).toMatchObject({ done: 2, total: 3, current: 'c' });
    const many = new SetupProgressTracker(['a', 'b']);
    for (let i = 0; i < 500; i++) many.feed(`line ${i}\n`);
    const log = many.progress().log;
    expect(log).toHaveLength(80);
    expect(log.at(-1)!.text).toBe('line 499');
  });
});

describe('SetupProgressBoard', () => {
  it('keeps a creation under its id while it runs, then lets it go', () => {
    const board = new SetupProgressBoard();
    expect(board.get('op1')).toBeNull();
    const feed = board.start('op1', ['a', 'b', 'c', 'd']);
    feed('[api] (api):\n');
    expect(board.get('op1')).toMatchObject({ text: 'Creating worktree for api', total: 4 });
    expect(board.get('other')).toBeNull();
    board.finish('op1');
    expect(board.get('op1')).toBeNull();
  });
});
