import { useEffect } from 'react';
import { CHAPTER_IDS } from '@/data/chapters';
import { startChapterJump } from '@/utils/chapterJump';
import { shouldIgnoreTextEntryShortcutTarget } from '@/utils/keyboardShortcuts';

export function scrollToChapter(index: number) {
  const id = CHAPTER_IDS[index];
  if (!id) return;
  const section = document.getElementById(id);
  if (!section) return;
  startChapterJump(section);
}

function getCurrentChapterIndex() {
  const chapterId = window.location.hash.replace('#', '');
  const index = CHAPTER_IDS.indexOf(chapterId);
  return index === -1 ? 0 : index;
}

export function useKeyboardNav(
  shortcutsEnabled = true,
  onNavigate?: (chapterId: string) => void
) {
  useEffect(() => {
    if (!shortcutsEnabled) {
      return;
    }

    function navigateToChapter(index: number) {
      scrollToChapter(index);
      onNavigate?.(CHAPTER_IDS[index]);
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (shouldIgnoreTextEntryShortcutTarget(e.target)) {
        return;
      }

      const normalizedKey = e.key.toLowerCase();

      if (e.key >= '1' && e.key <= '9') {
        const idx = parseInt(e.key, 10) - 1;
        if (idx < CHAPTER_IDS.length) {
          e.preventDefault();
          navigateToChapter(idx);
        }

        return;
      }

      if (e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey) {
        const chapterOffset =
          normalizedKey === 'n' ? 1 : normalizedKey === 'p' ? -1 : 0;

        const targetIndex = getCurrentChapterIndex() + chapterOffset;

        if (chapterOffset !== 0 && targetIndex in CHAPTER_IDS) {
          e.preventDefault();
          navigateToChapter(targetIndex);
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [shortcutsEnabled, onNavigate]);
}
