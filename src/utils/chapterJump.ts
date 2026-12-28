/** Marks the history entries of this page load, so a later load can tell them. */
export const visitId = Date.now();

/** The chapter a jump is heading to. While set, the address already names it. */
let jumpTarget: HTMLElement | null = null;

export function getJumpTarget() {
  return jumpTarget;
}

/** Aims a running jump at the chapter again after the page layout changed. */
export function redirectChapterJump() {
  jumpTarget?.scrollIntoView({ behavior: 'smooth' });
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
  section.scrollIntoView({ behavior: 'smooth' });
}
