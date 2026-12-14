import { describe, expect, it } from 'vitest';
import { creationFraction, creationTitle, logMark, progressLabel } from '../../src/web/src/state/creation-progress.js';

describe('what a creating draft row says', () => {
  it('names it by project and branch; the project alone for its own checkout', () => {
    expect(creationTitle({ target: 'mobile', branch: 'feat/csv' })).toBe('mobile · feat/csv');
    expect(creationTitle({ target: 'mobile', branch: '' })).toBe('mobile');
  });

  it('words the headline: the repo and its place once its turn has come; no count before; initializing with nothing known', () => {
    expect(progressLabel({ text: 'Creating worktree for api', current: 'api', done: 0, total: 12 })).toBe(
      'Creating worktree for api (1 of 12)',
    );
    expect(progressLabel({ text: 'Fetching 12 repos from their remotes', done: 0, total: 12 })).toBe(
      'Fetching 12 repos from their remotes',
    );
    expect(progressLabel(null)).toBe('initializing…');
    expect(progressLabel({})).toBe('initializing…');
  });

  it('fills the bar by the repos done, a started one counting half; no bar value for one repo or nothing known', () => {
    expect(creationFraction(null)).toBeNull();
    expect(creationFraction({ total: 1, done: 0 })).toBeNull();
    expect(creationFraction({ total: 4, done: 0 })).toBe(0);
    expect(creationFraction({ total: 4, done: 1, current: 'b' })).toBe(0.375);
    expect(creationFraction({ total: 4, done: 4, current: 'x' })).toBe(1);
  });

  it('marks a log line by what it is', () => {
    expect([logMark('done'), logMark('step'), logMark('warn'), logMark('info')]).toEqual(['✓', '▸', '!', '·']);
  });
});
