import { describe, expect, it } from 'vitest';
import { draftId, draftRowText, isDraftId } from '../../src/web/src/state/session-drafts.js';

describe('session drafts (New worktree as a temporary session)', () => {
  it('has ids of its own, which no session id can be', () => {
    expect(draftId(3)).toBe('draft-3');
    expect(isDraftId(draftId(1))).toBe(true);
    expect(isDraftId('3f2b9c1e-0000-4000-8000-000000000000')).toBe(false);
    expect(isDraftId(null)).toBe(false);
    expect(isDraftId(undefined)).toBe(false);
    expect(isDraftId('')).toBe(false);
  });

  it('says what its rail row is doing while it waits to be filled in', () => {
    expect(draftRowText()).toEqual({ slot: 'draft', line: 'no project yet' });
  });
});
