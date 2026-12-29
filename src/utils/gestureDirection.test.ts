import { describe, expect, it } from 'vitest';

import { getGestureDirection } from '@/utils/gestureDirection';

describe('getGestureDirection', () => {
  it.each([
    { move: 'no movement', x: 0, y: 0, expected: null },
    { move: 'finger jitter', x: 5, y: -4, expected: null },
    { move: 'a swipe right', x: 30, y: 6, expected: 'sideways' },
    { move: 'a swipe left', x: -30, y: -6, expected: 'sideways' },
    { move: 'a swipe up', x: 6, y: -30, expected: 'vertical' },
    { move: 'a swipe down', x: -6, y: 30, expected: 'vertical' },
    { move: 'an exact diagonal', x: 20, y: 20, expected: 'vertical' },
  ])('should read $move as $expected', ({ x, y, expected }) => {
    expect(
      getGestureDirection(
        { clientX: 100, clientY: 100 },
        { clientX: 100 + x, clientY: 100 + y }
      )
    ).toBe(expected);
  });
});
