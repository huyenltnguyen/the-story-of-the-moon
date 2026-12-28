import { useEffect, useState } from 'react';
import { Ch1, Ch2, Ch3, Ch4, Ch5, Ch6, Ch7 } from '@/chapters';
import { Chapter, MoonInterlude, NavStrip, Postcard } from '@/components';
import { postcards } from '@/content';
import { CHAPTER_IDS, CHAPTERS } from '@/data/chapters';
import { useAnimationsPreference } from '@/hooks/useAnimationsPreference';
import { useChapterFragmentSync } from '@/hooks/useChapterFragmentSync';
import { scrollToChapter, useKeyboardNav } from '@/hooks/useKeyboardNav';
import { useKeyboardShortcutsPreference } from '@/hooks/useKeyboardShortcutsPreference';
import { useTheme } from '@/hooks/useTheme';
import styles from './StoryPage.module.css';

function getChapterIndexFromAddress() {
  return CHAPTER_IDS.indexOf(window.location.hash.replace('#', ''));
}

export default function StoryPage() {
  const [activeChapterId, setActiveChapterId] = useState(
    () => CHAPTER_IDS[getChapterIndexFromAddress()] ?? 'chapter-1'
  );
  const { shortcutsEnabled, setShortcutsEnabled } =
    useKeyboardShortcutsPreference();
  const { animationsEnabled, setAnimationsEnabled } = useAnimationsPreference();
  const { darkThemeEnabled, setDarkThemeEnabled } = useTheme();

  useChapterFragmentSync(setActiveChapterId);
  useKeyboardNav(shortcutsEnabled, setActiveChapterId);

  useEffect(() => {
    const onHashChange = () => {
      const index = getChapterIndexFromAddress();
      if (index === -1) {
        return;
      }
      scrollToChapter(index);
      setActiveChapterId(CHAPTER_IDS[index]);
    };

    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const moonDiscPostcard = postcards.find(
    (postcard) => postcard.id === 'moon-disc'
  );
  const eclipsePostcard = postcards.find(
    (postcard) => postcard.id === 'eclipse'
  );
  const bootprintPostcard = postcards.find(
    (postcard) => postcard.id === 'bootprint'
  );

  return (
    <>
      <a href="#main" className="sr-only">
        Skip to main content
      </a>
      <NavStrip
        activeChapterId={activeChapterId}
        onNavigate={setActiveChapterId}
        shortcutsEnabled={shortcutsEnabled}
        onShortcutsEnabledChange={setShortcutsEnabled}
        animationsEnabled={animationsEnabled}
        onAnimationsEnabledChange={setAnimationsEnabled}
        darkThemeEnabled={darkThemeEnabled}
        onDarkThemeEnabledChange={setDarkThemeEnabled}
      />
      <main id="main" tabIndex={-1} className={styles.main}>
        <Chapter
          id="chapter-1"
          question={CHAPTERS[0].question}
          title={CHAPTERS[0].title}
        >
          <Ch1 />
        </Chapter>

        {moonDiscPostcard && <Postcard postcard={moonDiscPostcard} />}

        <Chapter
          id="chapter-2"
          question={CHAPTERS[1].question}
          title={CHAPTERS[1].title}
        >
          <Ch2 shortcutsEnabled={shortcutsEnabled} />
        </Chapter>

        {eclipsePostcard && <Postcard postcard={eclipsePostcard} />}

        <Chapter
          id="chapter-3"
          question={CHAPTERS[2].question}
          title={CHAPTERS[2].title}
        >
          <Ch3 />
        </Chapter>

        {bootprintPostcard && <Postcard postcard={bootprintPostcard} />}

        <Chapter
          id="chapter-4"
          question={CHAPTERS[3].question}
          title={CHAPTERS[3].title}
        >
          <Ch4 shortcutsEnabled={shortcutsEnabled} />
        </Chapter>

        <Chapter
          id="chapter-5"
          question={CHAPTERS[4].question}
          title={CHAPTERS[4].title}
        >
          <Ch5 />
        </Chapter>

        <Chapter
          id="chapter-6"
          question={CHAPTERS[5].question}
          title={CHAPTERS[5].title}
        >
          <Ch6 />
        </Chapter>

        <MoonInterlude />

        <Chapter
          id="chapter-7"
          question={CHAPTERS[6].question}
          title={CHAPTERS[6].title}
        >
          <Ch7 />
        </Chapter>
      </main>
    </>
  );
}
