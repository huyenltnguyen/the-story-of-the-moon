/**
 * Marks the history entries of this visit, so a later page load can tell them.
 * A reload keeps the entry, so it keeps the id too.
 */
export const visitId: number = history.state?.visitId ?? Date.now();

/** The chapter a jump is heading to. While set, the address already names it. */
let jumpTarget: HTMLElement | null = null;

export function getJumpTarget() {
  return jumpTarget;
}

/** Aims a running jump at the chapter again after the page layout changed. */
export function redirectChapterJump() {
  jumpTarget?.scrollIntoView();
}

export function endChapterJump() {
  jumpTarget = null;
}

/** The last chapter can be too short to reach the top of a tall window. */
export function isAtChapter(section: HTMLElement) {
  const { top } = section.getBoundingClientRect();
  const root = document.documentElement;
  const isPageBottom =
    window.scrollY + window.innerHeight >= root.scrollHeight - 1;
  return Math.abs(top) <= 1 || (top > 0 && isPageBottom);
}

export function setChapterInAddress(chapterId: string) {
  history.replaceState({ visitId }, '', `#${chapterId}`);
}

export function startChapterJump(section: HTMLElement) {
  // A jump that needs no movement sends no scroll events that could end it.
  jumpTarget = isAtChapter(section) ? null : section;
  setChapterInAddress(section.id);
  // Move focus so screen readers announce the chapter (the section is
  // labelled by its heading); scrolling alone is silent to assistive tech.
  section.focus({ preventScroll: true });
  // The page's CSS decides whether this glides or lands at once.
  section.scrollIntoView();
}
