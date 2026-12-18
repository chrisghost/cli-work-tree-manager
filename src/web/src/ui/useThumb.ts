import { useCallback, useEffect, useLayoutEffect, type RefObject } from 'react';

/** Puts the thumb behind the one that matches `selector` in `strip`, or takes it away when there is none (or it isn't laid out). */
export function measureThumb(strip: HTMLElement, selector: string): void {
  const on = strip.querySelector<HTMLElement>(selector);
  if (!on || on.offsetWidth === 0) {
    strip.removeAttribute('data-thumb');
    return;
  }
  strip.style.setProperty('--seg-x', `${on.offsetLeft}px`);
  strip.style.setProperty('--seg-w', `${on.offsetWidth}px`);
  if (!strip.hasAttribute('data-thumb')) {
    strip.setAttribute('data-thumb', 'set');
    // Two frames: the first paints it in place, the second lets it start sliding.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (strip.hasAttribute('data-thumb')) strip.setAttribute('data-thumb', 'ready');
      }),
    );
  }
}

/**
 * A strip of choices (a Segmented, the top bar's tabs) with one thumb behind the one that is on, which slides to the next
 * when the choice changes. The strip's CSS draws the thumb (`::before`) from two properties this sets on it, `--seg-x`
 * and `--seg-w`: where the chosen one starts and how wide it is. `data-thumb` says what state it is in: absent when
 * nothing is on (or the strip isn't shown), `set` for the first frame — it is simply where it belongs, no flight from the
 * corner — and `ready` after, when moves are animated.
 *
 * Measured after every render (a choice's label may change its width) and whenever the strip's own size changes (a window
 * resize, a font that arrives late). Without a layout (a test's DOM) it does nothing, and the one that is on keeps the
 * fill the CSS gives it.
 */
export function useThumb<T extends HTMLElement>(ref: RefObject<T | null>, selector: string): void {
  const measure = useCallback(() => {
    if (ref.current) measureThumb(ref.current, selector);
  }, [ref, selector]);

  useLayoutEffect(() => {
    measure();
  });

  useEffect(() => {
    const strip = ref.current;
    if (!strip || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(strip);
    void document.fonts?.ready.then(measure);
    return () => observer.disconnect();
  }, [measure, ref]);
}
