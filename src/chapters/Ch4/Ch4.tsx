import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { missions, getAsset } from '@/content';
import { photoSrcSet } from '@/content/photoVariants';
import { CreditCaption } from '@/components/CreditCaption/CreditCaption';
import { Kbd } from '@/components/Kbd/Kbd';
import { OptimizedImage } from '@/components/OptimizedImage/OptimizedImage';
import { Prose } from '@/components/Prose';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import type { Mission } from '@/types/content';
import {
  isButtonOrLinkTarget,
  shouldIgnorePageShortcut,
} from '@/utils/keyboardShortcuts';
import { BP_TABLET } from '@/utils/breakpoints';
import styles from './Ch4.module.css';

type Step = { kind: 'mission'; mission: Mission } | { kind: 'interlude' };

const INTERLUDE_BEFORE_KEY = 'artemis-2';
const INTERLUDE_TEXT = 'Fifty-three years pass.';

// The drawn width of each photo, which object-fit: cover can make wider than
// its frame.
const MISSION_PHOTO_SIZES =
  '(min-width: 1376px) 637px, (min-width: 900px) calc(50vw - 51px), calc(100vw - 84px)';
const EARTHRISE_SIZES =
  '(min-width: 1376px) 600px, (min-width: 600px) calc(44vw - 5px), calc(100vw - 50px)';
const EARTHSET_SIZES =
  '(min-width: 1376px) 675px, (min-width: 600px) calc(49.5vw - 5px), calc(112.5vw - 56px)';

// Per-mission photo framing overrides. Cover-crops can clip the wrong edge of
// a given photo; map the mission key to a CSS class that nudges object-position.
const PHOTO_POSITION_CLASS: Partial<Record<string, string>> = {
  'apollo-8': styles.photoTop,
  'apollo-11': styles.photoTop,
};

function buildSteps(list: Mission[]): Step[] {
  const out: Step[] = [];
  for (const m of list) {
    if (m.key === INTERLUDE_BEFORE_KEY) out.push({ kind: 'interlude' });
    out.push({ kind: 'mission', mission: m });
  }
  return out;
}

// The pinned cards are stacked in one place, so lazy loading alone would fetch
// every photo at once. Only the active mission and its neighbors need one.
function isNearActive(steps: Step[], index: number, active: number) {
  return steps
    .slice(Math.min(index, active) + 1, Math.max(index, active))
    .every((step) => step.kind !== 'mission');
}

function formatMissionDateRange(mission: Mission) {
  const launch = new Date(mission.date);
  const splash = new Date(mission.splashdownDate);
  const enDash = '\u2013';

  if (Number.isNaN(launch.getTime()) || Number.isNaN(splash.getTime())) {
    return `${mission.date}${enDash}${mission.splashdownDate}`;
  }

  const sameYear = launch.getFullYear() === splash.getFullYear();
  const sameMonth = sameYear && launch.getMonth() === splash.getMonth();
  const launchFormatter = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  });
  const splashMonthFormatter = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  });
  const splashDayFormatter = new Intl.DateTimeFormat('en-US', {
    day: 'numeric',
  });

  if (sameYear && sameMonth) {
    return `${launchFormatter.format(launch)}${enDash}${splashDayFormatter.format(splash)}, ${launch.getFullYear()}`;
  }

  if (sameYear) {
    return `${launchFormatter.format(launch)}${enDash}${splashMonthFormatter.format(splash)}, ${launch.getFullYear()}`;
  }

  return `${new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(launch)}${enDash}${new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(splash)}`;
}

function MissionPanel({
  mission,
  needsPhoto,
}: {
  mission: Mission;
  needsPhoto: boolean;
}) {
  // Once rendered, a photo stays.
  const [hasPhoto, setHasPhoto] = useState(needsPhoto);
  if (needsPhoto && !hasPhoto) {
    setHasPhoto(true);
  }

  const credit = getAsset(mission.photo.creditId);
  return (
    <article
      className={styles.panel}
      aria-labelledby={`mission-${mission.key}`}
    >
      <header className={styles.panelHeader}>
        <span>
          {mission.label} ·{' '}
          <span className={styles.panelDates}>
            {formatMissionDateRange(mission)}
          </span>
        </span>
      </header>
      <div className={styles.panelBody}>
        <div className={styles.panelText}>
          <h3 id={`mission-${mission.key}`} className={styles.oneLiner}>
            {mission.oneLiner}
          </h3>
          <p className={styles.crew}>{mission.crew.join(' · ')}</p>
          {mission.prose.map((p, i) => (
            <Prose as="p" width="full" key={i} className={styles.prose}>
              {p}
            </Prose>
          ))}
        </div>
        <figure
          className={styles.panelPhoto}
          aria-label={`${mission.label} photo`}
        >
          <div className={styles.photoFrame}>
            {hasPhoto && (
              <OptimizedImage
                src={mission.photo.src}
                avifSrcSet={photoSrcSet(mission.photo.src)}
                sizes={MISSION_PHOTO_SIZES}
                alt={mission.photo.alt}
                className={PHOTO_POSITION_CLASS[mission.key]}
                loading="lazy"
              />
            )}
          </div>
          {credit && (
            <figcaption className={styles.photoCaption}>
              <CreditCaption credit={credit} />
            </figcaption>
          )}
        </figure>
      </div>
    </article>
  );
}

function InterludePanel() {
  return (
    <div className={styles.interlude}>
      <p className={styles.interludeText}>{INTERLUDE_TEXT}</p>
    </div>
  );
}

function StepContent({
  step,
  needsPhoto,
}: {
  step: Step;
  needsPhoto: boolean;
}) {
  return step.kind === 'mission' ? (
    <MissionPanel mission={step.mission} needsPhoto={needsPhoto} />
  ) : (
    <InterludePanel />
  );
}

function StackedTimeline({ steps }: { steps: Step[] }) {
  return (
    <section className={styles.stack} aria-label="Apollo and Artemis missions">
      {steps.map((step, i) => (
        <StepContent key={i} step={step} needsPhoto />
      ))}
    </section>
  );
}

const TABLET_UP_QUERY = `(min-width: ${BP_TABLET}px)`;

// The inline tick rail replaces the dropdown from the tablet tier up. iPad
// portrait widths (810–1024) land here; the ticks pass WCAG 2.5.8 via the
// spacing exception, and the touch-tier height bump keeps them comfortable.
function useShowTicks() {
  const [showTicks, setShowTicks] = useState(
    () => window.matchMedia(TABLET_UP_QUERY).matches
  );

  useEffect(() => {
    const tabletUp = window.matchMedia(TABLET_UP_QUERY);
    const update = () => setShowTicks(tabletUp.matches);
    tabletUp.addEventListener('change', update);

    return () => {
      tabletUp.removeEventListener('change', update);
    };
  }, []);

  return showTicks;
}

/**
 * Whether the page is scrolling past a stage that stays in place. Until then
 * the sticky stage sits at the section's top edge, and afterward at its bottom
 * edge. The extra pixel absorbs fractional layout positions.
 */
function isPinned(section: HTMLElement | null, stage: HTMLElement | null) {
  if (!section || !stage) {
    return false;
  }

  const sectionRect = section.getBoundingClientRect();
  const stageRect = stage.getBoundingClientRect();
  return (
    stageRect.top - sectionRect.top > 1 &&
    sectionRect.bottom - stageRect.bottom > 1
  );
}

function PinnedTimeline({
  steps,
  shortcutsEnabled,
  reducedMotion,
}: {
  steps: Step[];
  shortcutsEnabled: boolean;
  reducedMotion: boolean;
}) {
  const [active, setActive] = useState(0);
  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const sentinelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const liveRef = useRef<HTMLDivElement | null>(null);
  const pendingJumpRef = useRef<{ index: number; scrollTop: number } | null>(
    null
  );
  const pendingJumpTimeoutRef = useRef<number | null>(null);
  const keyboardHintId = useId();

  const missionCount = useMemo(
    () => steps.filter((s) => s.kind === 'mission').length,
    [steps]
  );

  const clearPendingJump = useCallback(() => {
    pendingJumpRef.current = null;
    if (pendingJumpTimeoutRef.current !== null) {
      window.clearTimeout(pendingJumpTimeoutRef.current);
      pendingJumpTimeoutRef.current = null;
    }
  }, []);

  useEffect(() => clearPendingJump, [clearPendingJump]);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const pendingJump = pendingJumpRef.current;
        if (pendingJump) {
          const targetVisible = entries.some((entry) => {
            if (!entry.isIntersecting) return false;
            const idx = Number((entry.target as HTMLDivElement).dataset.step);
            return idx === pendingJump.index;
          });

          if (
            targetVisible ||
            Math.abs(window.scrollY - pendingJump.scrollTop) <= 2
          ) {
            setActive(pendingJump.index);
            clearPendingJump();
            return;
          }

          return;
        }

        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number((entry.target as HTMLDivElement).dataset.step);
            if (!Number.isNaN(idx)) setActive(idx);
          }
        }
      },
      { rootMargin: '-50% 0px -50% 0px', threshold: 0 }
    );
    sentinelRefs.current.forEach((el) => el && observer.observe(el));
    return () => {
      observer.disconnect();
      clearPendingJump();
    };
  }, [steps, clearPendingJump]);

  useEffect(() => {
    if (!liveRef.current) return;
    const step = steps[active];
    if (!step) return;
    if (step.kind === 'mission') {
      const num = steps
        .slice(0, active + 1)
        .filter((s) => s.kind === 'mission').length;
      liveRef.current.textContent = `${step.mission.label}, ${formatMissionDateRange(step.mission)}. ${num} of ${missionCount}.`;
    } else {
      liveRef.current.textContent = `Interlude. ${INTERLUDE_TEXT}`;
    }
  }, [active, steps, missionCount]);

  const jumpTo = useCallback(
    (index: number) => {
      const target = sentinelRefs.current[index];
      const section = sectionRef.current;
      const stage = stageRef.current;
      if (!target || !section) return;

      const targetRect = target.getBoundingClientRect();
      const sectionRect = section.getBoundingClientRect();
      const stageHeight = stage
        ? stage.getBoundingClientRect().height
        : window.innerHeight;
      const navHeight =
        parseFloat(
          getComputedStyle(document.documentElement).getPropertyValue(
            '--nav-height'
          )
        ) || 0;

      const desired =
        window.scrollY +
        targetRect.top +
        targetRect.height / 2 -
        window.innerHeight / 2;
      const minScroll = window.scrollY + sectionRect.top - navHeight;
      const maxScroll =
        window.scrollY + sectionRect.bottom - navHeight - stageHeight;
      const clamped = Math.max(minScroll, Math.min(maxScroll, desired));

      clearPendingJump();
      pendingJumpRef.current = { index, scrollTop: clamped };
      pendingJumpTimeoutRef.current = window.setTimeout(() => {
        pendingJumpRef.current = null;
        pendingJumpTimeoutRef.current = null;
      }, 1000);

      setActive(index);
      window.scrollTo({
        top: clamped,
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
    },
    [clearPendingJump, reducedMotion]
  );

  const handleKey = useCallback(
    (e: KeyboardEvent | React.KeyboardEvent) => {
      if (
        shouldIgnorePageShortcut(e) ||
        !isPinned(sectionRef.current, stageRef.current)
      ) {
        return;
      }

      const lastIndex = steps.length - 1;
      const targets: Record<string, number> = {
        ArrowLeft: Math.max(0, active - 1),
        ArrowRight: Math.min(lastIndex, active + 1),
        '[': 0,
        ']': lastIndex,
      };
      const next = targets[e.key];

      if (next === undefined || next === active) {
        return;
      }

      e.preventDefault();
      jumpTo(next);
    },
    [active, steps.length, jumpTo]
  );

  useEffect(() => {
    if (!shortcutsEnabled) {
      return;
    }

    function handleWindowKeyDown(event: KeyboardEvent) {
      const target = event.target;
      if (target instanceof HTMLElement) {
        const isInsideTimeline = sectionRef.current?.contains(target);
        if (isInsideTimeline) return;

        if (isButtonOrLinkTarget(target)) return;
      }

      handleKey(event);
    }

    window.addEventListener('keydown', handleWindowKeyDown);
    return () => window.removeEventListener('keydown', handleWindowKeyDown);
  }, [handleKey, shortcutsEnabled]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const applyStepLength = () => {
      section.style.setProperty(
        '--step-length',
        `${Math.round(window.innerHeight * 0.5)}px`
      );
    };

    applyStepLength();
    window.addEventListener('resize', applyStepLength);
    return () => window.removeEventListener('resize', applyStepLength);
  }, []);

  return (
    <section
      ref={sectionRef}
      className={styles.pinSection}
      aria-label="Apollo and Artemis missions"
      aria-describedby={keyboardHintId}
      tabIndex={0}
      onKeyDown={handleKey}
    >
      <div className={styles.sentinelTrack} aria-hidden="true">
        {steps.map((step, i) => (
          <div
            key={i}
            ref={(el) => {
              sentinelRefs.current[i] = el;
            }}
            data-step={i}
            className={`${styles.sentinel} ${step.kind === 'interlude' ? styles.sentinelInterlude : ''}`}
          />
        ))}
      </div>

      <div ref={stageRef} className={styles.stage}>
        <div className={styles.rail}>
          <ol className={styles.railTicks} aria-label="Timeline progress">
            {steps.map((step, i) => {
              const isActive = i === active;
              const label =
                step.kind === 'mission'
                  ? `${step.mission.label}, ${formatMissionDateRange(step.mission)}`
                  : 'Interlude';
              return (
                <li
                  key={i}
                  className={`${styles.tickItem} ${step.kind === 'interlude' ? styles.tickItemInterlude : ''}`}
                >
                  <button
                    type="button"
                    className={`${styles.tick} ${isActive ? styles.tickActive : ''}`}
                    aria-label={label}
                    aria-current={isActive ? 'true' : undefined}
                    onClick={() => jumpTo(i)}
                  />
                </li>
              );
            })}
          </ol>
          <p id={keyboardHintId} className={styles.keyboardHint}>
            Scroll up / down, or use <Kbd tone="muted">←</Kbd> /{' '}
            <Kbd tone="muted">→</Kbd> to move through the timeline. Use{' '}
            <Kbd tone="muted" label="left bracket">
              [
            </Kbd>{' '}
            /{' '}
            <Kbd tone="muted" label="right bracket">
              ]
            </Kbd>{' '}
            to jump to first / last.
          </p>
        </div>

        <div
          data-deck
          className={`${styles.deck} ${reducedMotion ? styles.deckInstant : ''}`}
        >
          {steps.map((step, i) => {
            const isActive = i === active;
            const offset = i - active;
            return (
              <div
                key={i}
                className={`${styles.deckSlot} ${isActive ? styles.deckSlotActive : ''} ${step.kind === 'interlude' ? styles.deckSlotInterlude : ''}`}
                style={{ '--offset': offset } as React.CSSProperties}
                aria-hidden={!isActive}
                inert={!isActive}
              >
                <StepContent
                  step={step}
                  needsPhoto={isNearActive(steps, i, active)}
                />
              </div>
            );
          })}
        </div>
      </div>

      <div
        ref={liveRef}
        className={styles.srOnly}
        aria-live="polite"
        aria-atomic="true"
      />
    </section>
  );
}

function Diptych() {
  const earthrise = getAsset('apollo-8-earthrise');
  const earthset = getAsset('artemis-ii-earthset');
  return (
    <section className={styles.diptych} aria-labelledby="diptych-title">
      <h3 id="diptych-title" className={styles.diptychTitle}>
        The same horizon
      </h3>
      <div className={styles.diptychImages}>
        {earthrise && (
          <figure
            className={styles.diptychFigure}
            aria-label="Apollo 8 Earthrise"
          >
            <div className={styles.diptychFrame}>
              <OptimizedImage
                src={`/${earthrise.file}`}
                avifSrcSet={photoSrcSet(`/${earthrise.file}`)}
                sizes={EARTHRISE_SIZES}
                className={styles.earthriseImage}
                alt={earthrise.alt}
                loading="lazy"
              />
            </div>
            <figcaption className={styles.diptychCaption}>
              <CreditCaption credit={earthrise} />
            </figcaption>
          </figure>
        )}
        {earthset && (
          <figure
            className={styles.diptychFigure}
            aria-label="Artemis II Earthset"
          >
            <div className={styles.diptychFrame}>
              <OptimizedImage
                src={`/${earthset.file}`}
                avifSrcSet={photoSrcSet(`/${earthset.file}`)}
                sizes={EARTHSET_SIZES}
                alt={earthset.alt}
                loading="lazy"
              />
            </div>
            <figcaption className={styles.diptychCaption}>
              <CreditCaption credit={earthset} />
            </figcaption>
          </figure>
        )}
      </div>
      <Prose as="p" className={styles.diptychTie}>
        In 1968, the Apollo 8 crew was caught off guard by a striking sight:
        Earth rising as a fragile blue marble against the dark void. Bill Anders
        captured the moment spontaneously during an unplanned pause in their
        schedule, and said afterward that they had come to explore the Moon and
        ended up discovering Earth. The picture he brought back changed how the
        planet saw itself.
      </Prose>
      <Prose as="p" className={styles.diptychTie}>
        Fifty-eight years later, the Artemis II crew headed for the same vantage
        with cameras already set up, taking Earthset as Earth slipped behind the
        lunar horizon. This time, looking backward was a deliberate act of
        self-discovery.
      </Prose>
    </section>
  );
}

type Ch4Props = {
  shortcutsEnabled?: boolean;
};

export default function Ch4({ shortcutsEnabled = true }: Ch4Props) {
  const steps = useMemo(() => buildSteps(missions), []);
  const reducedMotion = useReducedMotion();
  const showTicks = useShowTicks();

  return (
    <>
      <Prose className={styles.intro}>
        <p>
          For thousands of years, reaching the Moon lived only in the human
          imagination. As early as the second century, the satirist Lucian of
          Samosata wrote of sailing ships lifted into the sky by a whirlwind, a
          whimsical dream that 17th-century astronomy began translating into
          mathematics and 19th-century science fiction kept alive.
        </p>
        <p>
          By the mid-20th century, this dream finally shifted from fantasy to
          physics. To conquer a journey so vast, exploration had to become a
          step-by-step blueprint. This methodical strategy defined NASA's Apollo
          program, and it remains the approach driving the modern Artemis
          missions today.
        </p>
      </Prose>

      {showTicks ? (
        <PinnedTimeline
          steps={steps}
          shortcutsEnabled={shortcutsEnabled}
          reducedMotion={reducedMotion}
        />
      ) : (
        <StackedTimeline steps={steps} />
      )}

      <Diptych />
    </>
  );
}
