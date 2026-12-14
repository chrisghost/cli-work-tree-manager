// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { useCreationProgress } from '../../src/web/src/state/creation-progress.js';
import type { SetupProgress } from '../../src/core/api-types.js';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('useCreationProgress', () => {
  let container: HTMLDivElement;
  let root: Root;
  beforeEach(() => {
    vi.useFakeTimers();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });
  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.useRealTimers();
  });

  function mount(load: (op: string) => Promise<Partial<SetupProgress>>) {
    const seen: (Partial<SetupProgress> | null)[] = [];
    const Probe = ({ opId }: { opId: string | null }) => {
      seen.push(useCreationProgress(opId, load, 100));
      return null;
    };
    const render = (opId: string | null) => act(() => root.render(createElement(Probe, { opId })));
    return { seen, render };
  }

  it('asks nothing while not creating', async () => {
    const load = vi.fn().mockResolvedValue({ text: 'x' });
    const { render } = mount(load);
    render(null);
    await act(() => vi.advanceTimersByTimeAsync(500));
    expect(load).not.toHaveBeenCalled();
  });

  it("asks under the creation's id while it runs, and shows what was said", async () => {
    const load = vi.fn().mockResolvedValue({ text: 'Creating worktree for api', done: 1, total: 3, log: [] });
    const { seen, render } = mount(load);
    render('op-1');
    await act(() => vi.advanceTimersByTimeAsync(150));
    expect(load).toHaveBeenCalledWith('op-1');
    expect(seen.at(-1)).toMatchObject({ text: 'Creating worktree for api', total: 3 });
  });

  it("stops asking when the creation ends, and an earlier creation's answer is not the next one's", async () => {
    const load = vi.fn().mockResolvedValue({ text: 'first', log: [] });
    const { seen, render } = mount(load);
    render('op-1');
    await act(() => vi.advanceTimersByTimeAsync(150));
    expect(seen.at(-1)).toMatchObject({ text: 'first' });
    render(null);
    const calls = load.mock.calls.length;
    await act(() => vi.advanceTimersByTimeAsync(500));
    expect(load.mock.calls.length).toBe(calls);
    expect(seen.at(-1)).toBeNull();
    render('op-2');
    expect(seen.at(-1)).toBeNull();
  });
});
