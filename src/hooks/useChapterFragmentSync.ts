import { useEffect, useLayoutEffect } from 'react';
import { CHAPTER_IDS } from '@/data/chapters';
import {
  endChapterJump,
  getJumpTarget,
  isAtChapter,
  redirectChapterJump,
  setChapterInAddress,
  visitId,
} from '@/utils/chapterJump';

const SCROLL_POSITION_KEY = 'story.scrollPosition';

const SCROLL_KEYS = [
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown',
  'Home',
  'End',
  ' ',
];

type SavedPosition = { visitId: number; scrollY: number };

function saveScrollPosition() {
  if (document.visibilityState === 'hidden') {
    const position: SavedPosition = { visitId, scrollY: window.scrollY };
    sessionStorage.setItem(SCROLL_POSITION_KEY, JSON.stringify(position));
  }
}

/**
 * The place the reader left, when this page load returns them to it. A reload
 * or a return through history keeps the state of the history entry. A new
 * visit has none, and another visit in the same tab has a different id.
 */
function getReturnPosition() {
  const saved = sessionStorage.getItem(SCROLL_POSITION_KEY);
  if (saved === null) {
    return null;
  }

  const position = JSON.parse(saved) as SavedPosition;
  return history.state?.visitId === position.visitId ? position.scrollY : null;
}

/** How to reach the place this page load should open at, if not the top. */
function getLanding() {
  const returnPosition = getReturnPosition();
  // 'auto' would follow the smooth scrolling set in the page's CSS.
  if (returnPosition !== null) {
    return () => window.scrollTo({ top: returnPosition, behavior: 'instant' });
  }

  const chapterId = window.location.hash.replace('#', '');
  if (!CHAPTER_IDS.includes(chapterId)) {
    return null;
  }
  return () =>
    document.getElementById(chapterId)?.scrollIntoView({ behavior: 'instant' });
}

/** Keeps the page position, the address, and the current chapter in step. */
export function useChapterFragmentSync(
  onActiveChapterChange?: (chapterId: string) => void
) {
  useLayoutEffect(() => {
    history.scrollRestoration = 'manual';

    const land = getLanding();
    if (!land) {
      return;
    }
    land();

    // The page still moves while it loads: web fonts change the height of the
    // text, and Firefox scrolls to the address by itself right after the load
    // event. Land again after each, unless the reader has taken over.
    const readerInput = new AbortController();
    const { signal } = readerInput;
    const landAgain = () => {
      if (!signal.aborted) {
        land();
      }
    };
    for (const type of ['wheel', 'touchmove', 'keydown', 'pointerdown']) {
      window.addEventListener(type, () => readerInput.abort(), {
        passive: true,
        signal,
      });
    }
    void document.fonts.ready.then(landAgain);
    window.addEventListener('load', () => requestAnimationFrame(landAgain), {
      signal,
    });

    return () => readerInput.abort();
  }, []);

  useEffect(() => {
    // Unlike pagehide, this also runs before a phone discards a background tab.
    document.addEventListener('visibilitychange', saveScrollPosition);
    return () =>
      document.removeEventListener('visibilitychange', saveScrollPosition);
  }, []);

  useEffect(() => {
    const elements = CHAPTER_IDS.map((id) =>
      document.getElementById(id)
    ).filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) {
      return;
    }

    const chaptersInBand = new Set<Element>();
    // Between chapters the band is empty, and the last one seen stays current.
    let lastSeenId: string | null = null;

    function showLastSeenChapter() {
      if (lastSeenId === null) {
        return;
      }
      setChapterInAddress(lastSeenId);
      onActiveChapterChange?.(lastSeenId);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            chaptersInBand.add(entry.target);
          } else {
            chaptersInBand.delete(entry.target);
          }
        }

        const current = elements.find((el) => chaptersInBand.has(el));
        if (!current) {
          return;
        }

        lastSeenId = current.id;
        if (!getJumpTarget()) {
          showLastSeenChapter();
        }
      },
      { threshold: 0, rootMargin: '-30% 0px -60% 0px' }
    );

    // A smooth scroll keeps its first destination, so text that changes height
    // on the way, such as when web fonts arrive, would leave it off the mark.
    const pageSizeObserver = new ResizeObserver(redirectChapterJump);

    function interruptJump() {
      if (!getJumpTarget()) {
        return;
      }
      endChapterJump();
      showLastSeenChapter();
    }

    function handleScroll() {
      const target = getJumpTarget();
      if (target && isAtChapter(target)) {
        lastSeenId = target.id;
        endChapterJump();
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (SCROLL_KEYS.includes(event.key)) {
        interruptJump();
      }
    }

    function handlePointerDown(event: PointerEvent) {
      const isScrollbar = event.target === document.documentElement;
      if (isScrollbar) {
        interruptJump();
      }
    }

    elements.forEach((el) => observer.observe(el));
    pageSizeObserver.observe(document.body);
    window.addEventListener('scroll', handleScroll);
    // Covers every other way to stop a jump. Safari before 26.2 lacks the
    // event, and there the listeners below cover the reader's own scrolling.
    window.addEventListener('scrollend', interruptJump);
    window.addEventListener('wheel', interruptJump, { passive: true });
    window.addEventListener('touchmove', interruptJump, { passive: true });
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('pointerdown', handlePointerDown);

    return () => {
      observer.disconnect();
      pageSizeObserver.disconnect();
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('scrollend', interruptJump);
      window.removeEventListener('wheel', interruptJump);
      window.removeEventListener('touchmove', interruptJump);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('pointerdown', handlePointerDown);
      endChapterJump();
    };
  }, [onActiveChapterChange]);
}
