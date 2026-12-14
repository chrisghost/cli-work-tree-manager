import { describe, expect, it } from 'vitest';
import { creationFraction, creationTitle, logMark, progressLabel } from '../../src/web/src/state/creation-progress.js';

describe('what a creating draft row says', () => {
  it('names it by project and branch; the project alone for its own checkout', () => {
    expect(creationTitle({ target: 'mobile', branch: 'feat/csv' })).toBe('mobile · feat/csv');
    expect(creationTitle({ target: 'mobile', branch: '' })).toBe('mobile');
  });

  it('words the headline: the repo and its place once its turn has come; no count before; initializing with nothing known', () => {
    expect(progressLabel({ text: 'Creating worktree for api', current: 'api', done: 0, total: 12 })).toBe(
      'Creating worktree for api (0 of 12 done)',
    );
    expect(progressLabel({ text: 'Finishing up', done: 12, total: 12 })).toBe('Finishing up (12 of 12 done)');
    // The fetch has its own count in the text and none for the bar (setup-progress.ts).
    expect(progressLabel({ text: 'Fetching repos from their remotes (4 of 12)' })).toBe('Fetching repos from their remotes (4 of 12)');
    expect(progressLabel(null)).toBe('initializing…');
    expect(progressLabel({})).toBe('initializing…');
  });

  it('fills the bar by the repos made, one Nth each (10 repos: 10% a repo); a repo under way adds nothing', () => {
    expect(creationFraction(null)).toBeNull();
    expect(creationFraction({ total: 10, done: 0, current: 'a' })).toBe(0);
    expect(creationFraction({ total: 10, done: 1, current: 'b' })).toBe(0.1);
    expect(creationFraction({ total: 10, done: 7 })).toBe(0.7);
    expect(creationFraction({ total: 10, done: 10 })).toBe(1);
  });

  it('has no bar value (it just moves) for one repo, or before the first repo: the fetch and the preparing', () => {
    expect(creationFraction({ total: 1, done: 0 })).toBeNull();
    expect(creationFraction({ text: 'Fetching repos from their remotes (2 of 10)' })).toBeNull();
    expect(creationFraction({ total: 10 })).toBeNull();
  });

  it('marks a log line by what it is', () => {
    expect([logMark('done'), logMark('step'), logMark('warn'), logMark('info')]).toEqual(['✓', '▸', '!', '·']);
  });
});
