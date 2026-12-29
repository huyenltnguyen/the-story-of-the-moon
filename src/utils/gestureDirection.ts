export type GestureDirection = 'sideways' | 'vertical';

type Point = { clientX: number; clientY: number };

// Movement below this is finger jitter with no readable direction.
const DIRECTION_THRESHOLD_PX = 8;

/**
 * Which way a touch gesture is heading, or null while it has moved too little
 * to tell. A diagonal counts as vertical, leaving it to the page to scroll.
 */
export function getGestureDirection(
  start: Point,
  current: Point
): GestureDirection | null {
  const dx = Math.abs(current.clientX - start.clientX);
  const dy = Math.abs(current.clientY - start.clientY);

  if (Math.max(dx, dy) < DIRECTION_THRESHOLD_PX) {
    return null;
  }

  return dx > dy ? 'sideways' : 'vertical';
}
