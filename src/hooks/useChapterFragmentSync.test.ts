import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';

import { useChapterFragmentSync } from '@/hooks/useChapterFragmentSync';
import { startChapterJump } from '@/utils/chapterJump';

function HookHarness({
  onActiveChapterChange,
}: {
  onActiveChapterChange?: (chapterId: string) => void;
}) {
  useChapterFragmentSync(onActiveChapterChange);
  return null;
}

function addChapterElements() {
  for (let i = 1; i <= 6; i += 1) {
    const section = document.createElement('section');
    section.id = `chapter-${i}`;
    section.scrollIntoView = vi.fn();
    document.body.append(section);
  }
}

describe('useChapterFragmentSync', () => {
  let callback: IntersectionObserverCallback | undefined;
  const observe = vi.fn();
  const disconnect = vi.fn();
  const unobserve = vi.fn();
  const takeRecords = vi.fn<() => IntersectionObserverEntry[]>(() => []);

  beforeEach(() => {
    document.body.innerHTML = '';
    window.location.hash = '';
    addChapterElements();

    class IntersectionObserverMock {
      root: Element | Document | null = null;
      rootMargin = '';
      thresholds: ReadonlyArray<number> = [];

      constructor(cb: IntersectionObserverCallback) {
        callback = cb;
      }
      observe = observe;
      disconnect = disconnect;
      unobserve = unobserve;
      takeRecords = takeRecords;
    }

    vi.stubGlobal(
      'IntersectionObserver',
      IntersectionObserverMock as unknown as typeof IntersectionObserver
    );
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = vi.fn();
        disconnect = vi.fn();
      }
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('calls history.replaceState when a chapter intersects and never calls pushState', () => {
    const onActiveChapterChange = vi.fn();
    const replaceSpy = vi.spyOn(window.history, 'replaceState');
    const pushSpy = vi.spyOn(window.history, 'pushState');

    render(createElement(HookHarness, { onActiveChapterChange }));

    expect(callback).toBeDefined();

    callback?.(
      [
        {
          isIntersecting: true,
          target: document.getElementById('chapter-2') as Element,
        } as IntersectionObserverEntry,
      ],
      {} as IntersectionObserver
    );

    expect(replaceSpy).toHaveBeenCalledWith(
      expect.anything(),
      '',
      '#chapter-2'
    );
    expect(pushSpy).not.toHaveBeenCalled();
    expect(onActiveChapterChange).toHaveBeenCalledWith('chapter-2');
  });

  it('uses only the first intersecting entry for fragment updates', () => {
    const replaceSpy = vi.spyOn(window.history, 'replaceState');

    render(createElement(HookHarness));

    callback?.(
      [
        {
          isIntersecting: true,
          target: document.getElementById('chapter-3') as Element,
        } as IntersectionObserverEntry,
        {
          isIntersecting: true,
          target: document.getElementById('chapter-4') as Element,
        } as IntersectionObserverEntry,
      ],
      {} as IntersectionObserver
    );

    expect(replaceSpy).toHaveBeenCalledTimes(1);
    expect(replaceSpy).toHaveBeenCalledWith(
      expect.anything(),
      '',
      '#chapter-3'
    );
  });

  function reportBand(changes: Record<string, boolean>) {
    callback?.(
      Object.entries(changes).map(
        ([id, isIntersecting]) =>
          ({
            isIntersecting,
            target: document.getElementById(id) as Element,
          }) as IntersectionObserverEntry
      ),
      {} as IntersectionObserver
    );
  }

  function placeChapter(id: string, top: number) {
    const section = document.getElementById(id) as HTMLElement;
    vi.spyOn(section, 'getBoundingClientRect').mockReturnValue({
      top,
    } as DOMRect);
    return section;
  }

  it('should return to Chapter 4 when the reader scrolls back over the border with Chapter 5', () => {
    const onActiveChapterChange = vi.fn();
    render(createElement(HookHarness, { onActiveChapterChange }));

    reportBand({ 'chapter-4': true });
    reportBand({ 'chapter-5': true });
    reportBand({ 'chapter-5': false });

    expect(window.location.hash).toBe('#chapter-4');
    expect(onActiveChapterChange).toHaveBeenLastCalledWith('chapter-4');
  });

  it('should name the chapter in view when the reader interrupts a jump', () => {
    const onActiveChapterChange = vi.fn();
    render(createElement(HookHarness, { onActiveChapterChange }));
    // jsdom has no page height, so only a chapter above the window is not
    // taken for one at the page bottom.
    startChapterJump(placeChapter('chapter-1', -5000));

    reportBand({ 'chapter-3': true });
    expect(window.location.hash).toBe('#chapter-1');

    window.dispatchEvent(new Event('wheel'));

    expect(window.location.hash).toBe('#chapter-3');
    expect(onActiveChapterChange).toHaveBeenLastCalledWith('chapter-3');
  });

  it('should follow the scroll again after a jump that needs no movement', () => {
    render(createElement(HookHarness));
    startChapterJump(placeChapter('chapter-2', 0));

    reportBand({ 'chapter-3': true });

    expect(window.location.hash).toBe('#chapter-3');
  });

  it('should keep the chosen chapter when the jump ends at the page bottom before the chapter reaches the band', () => {
    render(createElement(HookHarness));
    const section = placeChapter('chapter-6', -5000);
    startChapterJump(section);
    reportBand({ 'chapter-5': true });

    placeChapter('chapter-6', 600);
    window.dispatchEvent(new Event('scroll'));
    window.dispatchEvent(new Event('scrollend'));

    expect(window.location.hash).toBe('#chapter-6');
  });
});
