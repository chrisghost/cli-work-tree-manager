import { afterEach, describe, expect, it, vi } from 'vitest';
import { measureThumb } from '../../src/web/src/ui/useThumb.js';

/** Just enough of an element for measureThumb: attributes, custom properties, and a child found by selector. */
function fakeStrip(on: { offsetLeft: number; offsetWidth: number } | null) {
  const attrs = new Map<string, string>();
  const props = new Map<string, string>();
  const strip = {
    querySelector: () => on,
    hasAttribute: (n: string) => attrs.has(n),
    setAttribute: (n: string, v: string) => void attrs.set(n, v),
    removeAttribute: (n: string) => void attrs.delete(n),
    style: { setProperty: (n: string, v: string) => void props.set(n, v) },
  };
  return { strip: strip as unknown as HTMLElement, attrs, props };
}

describe('measureThumb (the thumb a Segmented and the top bar slide behind the chosen one)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('places the thumb at the chosen one’s start and width, in place on the first frame, sliding after', () => {
    const frames: Array<() => void> = [];
    vi.stubGlobal('requestAnimationFrame', (f: () => void) => frames.push(f));
    const { strip, attrs, props } = fakeStrip({ offsetLeft: 120, offsetWidth: 64 });
    measureThumb(strip, '.on');
    expect(props.get('--seg-x')).toBe('120px');
    expect(props.get('--seg-w')).toBe('64px');
    expect(attrs.get('data-thumb')).toBe('set');
    // Two animation frames later it is allowed to animate; one is not enough.
    frames.shift()!();
    expect(attrs.get('data-thumb')).toBe('set');
    frames.shift()!();
    expect(attrs.get('data-thumb')).toBe('ready');
  });

  it('moves a thumb that is already there without starting over', () => {
    vi.stubGlobal('requestAnimationFrame', () => 0);
    const { strip, attrs, props } = fakeStrip({ offsetLeft: 10, offsetWidth: 40 });
    attrs.set('data-thumb', 'ready');
    measureThumb(strip, '.on');
    expect(props.get('--seg-x')).toBe('10px');
    expect(attrs.get('data-thumb')).toBe('ready');
  });

  it('takes the thumb away when nothing is chosen, or the strip has no layout (hidden, or a test’s DOM)', () => {
    for (const on of [null, { offsetLeft: 0, offsetWidth: 0 }]) {
      const { strip, attrs } = fakeStrip(on);
      attrs.set('data-thumb', 'ready');
      measureThumb(strip, '.on');
      expect(attrs.has('data-thumb')).toBe(false);
    }
  });
});
