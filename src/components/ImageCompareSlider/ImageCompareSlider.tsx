import { useId, useLayoutEffect, useRef } from 'react';
import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react';

import { OptimizedImage } from '@/components/OptimizedImage/OptimizedImage';
import { getGestureDirection } from '@/utils/gestureDirection';
import { hasBrowserModifier } from '@/utils/keyboardShortcuts';

import styles from './ImageCompareSlider.module.css';

type Props = {
  label: string;
  originalSrc: string;
  originalAvifSrcSet?: string;
  originalAlt: string;
  originalLabel: string;
  topographicSrc: string;
  topographicAvifSrcSet?: string;
  topographicAlt: string;
  topographicLabel: string;
  describedBy?: string;
  sizes?: string;
  value: number;
  onValueChange: (value: number) => void;
};

const MIN_VALUE = 0;
const MAX_VALUE = 100;
const STEP = 1;
const PAGE_STEP = 10;

function clampValue(value: number) {
  return Math.min(MAX_VALUE, Math.max(MIN_VALUE, value));
}

function getValueText(
  value: number,
  originalLabel: string,
  topographicLabel: string
) {
  if (value <= MIN_VALUE) {
    return `Full ${topographicLabel.toLowerCase()} view`;
  }

  if (value >= MAX_VALUE) {
    return `Full ${originalLabel.toLowerCase()} view`;
  }

  return `${value}% ${originalLabel.toLowerCase()}, ${MAX_VALUE - value}% ${topographicLabel.toLowerCase()}`;
}

export function ImageCompareSlider({
  label,
  originalSrc,
  originalAvifSrcSet,
  originalAlt,
  originalLabel,
  topographicSrc,
  topographicAvifSrcSet,
  topographicAlt,
  topographicLabel,
  describedBy,
  sizes,
  value,
  onValueChange,
}: Props) {
  const valueText = getValueText(value, originalLabel, topographicLabel);
  // The reveal interaction is purely visual, so the comparison's meaning is
  // carried by one combined text alternative (read once, in reading order:
  // original then derived view) rather than two separately-navigated images.
  const descriptionId = useId();
  const description = `${originalAlt} ${topographicAlt}`;
  const frameRef = useRef<HTMLDivElement | null>(null);
  const handleRef = useRef<HTMLDivElement | null>(null);
  const activePointerRef = useRef<number | null>(null);
  // A touch that may yet turn out to be the page scrolling.
  const pendingTouchRef = useRef<{
    pointerId: number;
    clientX: number;
    clientY: number;
  } | null>(null);
  const lastReportedValueRef = useRef(value);

  useLayoutEffect(() => {
    if (value === lastReportedValueRef.current) {
      return;
    }

    lastReportedValueRef.current = value;

    const frame = frameRef.current;
    const pointerId = activePointerRef.current;

    if (frame && pointerId !== null) {
      try {
        frame.releasePointerCapture(pointerId);
      } catch {
        // pointer was not captured; nothing to release
      }
    }

    activePointerRef.current = null;
  }, [value]);

  const reportValue = (nextValue: number) => {
    lastReportedValueRef.current = nextValue;
    onValueChange(nextValue);
  };

  const updateFromPointer = (clientX: number) => {
    const frame = frameRef.current;

    if (!frame) {
      return;
    }

    const rect = frame.getBoundingClientRect();

    if (rect.width <= 0) {
      return;
    }

    const ratio = (clientX - rect.left) / rect.width;
    reportValue(clampValue(Math.round(ratio * MAX_VALUE)));
  };

  const focusHandle = () => {
    handleRef.current?.focus({
      preventScroll: true,
      focusVisible: false,
    } as FocusOptions & { focusVisible?: boolean });
  };

  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    activePointerRef.current = event.pointerId;
    focusHandle();
    updateFromPointer(event.clientX);
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== undefined && event.button !== 0) {
      return;
    }

    event.preventDefault();

    if (event.pointerType === 'touch') {
      const { pointerId, clientX, clientY } = event;
      pendingTouchRef.current = { pointerId, clientX, clientY };
      return;
    }

    startDrag(event);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const pending = pendingTouchRef.current;

    if (pending?.pointerId === event.pointerId) {
      const direction = getGestureDirection(pending, event);

      if (direction !== null) {
        pendingTouchRef.current = null;
      }

      if (direction === 'sideways') {
        startDrag(event);
      }

      return;
    }

    if (activePointerRef.current !== event.pointerId) {
      return;
    }

    updateFromPointer(event.clientX);
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    // Lifting a touch that never moved far enough to have a direction is a tap.
    if (pendingTouchRef.current?.pointerId === event.pointerId) {
      focusHandle();
      updateFromPointer(event.clientX);
    }

    handlePointerEnd(event);
  };

  const handlePointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    if (pendingTouchRef.current?.pointerId === event.pointerId) {
      pendingTouchRef.current = null;
    }

    if (activePointerRef.current !== event.pointerId) {
      return;
    }

    activePointerRef.current = null;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (hasBrowserModifier(event)) {
      return;
    }

    const keySteps: Record<string, number> = {
      ArrowLeft: -STEP,
      ArrowDown: -STEP,
      ArrowRight: STEP,
      ArrowUp: STEP,
      PageDown: -PAGE_STEP,
      PageUp: PAGE_STEP,
      Home: -MAX_VALUE,
      End: MAX_VALUE,
    };

    const delta = keySteps[event.key];

    if (delta === undefined) {
      return;
    }

    event.preventDefault();
    reportValue(clampValue(value + delta));
  };

  return (
    <div
      className={styles.root}
      style={{ '--split-position': `${value}%` } as CSSProperties}
    >
      <p id={descriptionId} className="sr-only">
        {description}
      </p>
      <div
        ref={frameRef}
        className={styles.frame}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerEnd}
      >
        <div className={styles.scene}>
          <OptimizedImage
            className={styles.baseImage}
            src={topographicSrc}
            avifSrcSet={topographicAvifSrcSet}
            sizes={sizes}
            alt=""
            loading="lazy"
          />
          <div className={styles.overlayLayer}>
            <OptimizedImage
              className={styles.overlayImage}
              src={originalSrc}
              avifSrcSet={originalAvifSrcSet}
              sizes={sizes}
              alt=""
              loading="lazy"
            />
          </div>
          <div className={styles.divider}>
            <div
              ref={handleRef}
              className={styles.handle}
              role="slider"
              tabIndex={0}
              aria-label={label}
              aria-describedby={
                [descriptionId, describedBy].filter(Boolean).join(' ') ||
                undefined
              }
              aria-valuemin={MIN_VALUE}
              aria-valuemax={MAX_VALUE}
              aria-valuenow={value}
              aria-valuetext={valueText}
              aria-orientation="horizontal"
              onKeyDown={handleKeyDown}
            />
          </div>
          <div className={styles.badgeRow} aria-hidden="true">
            <span className={styles.badge}>{originalLabel}</span>
            <span className={styles.badge}>{topographicLabel}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
