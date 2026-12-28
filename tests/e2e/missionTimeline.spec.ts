import { test, expect, type Page } from '@playwright/test';

// Web fonts that arrive late change the scroll offset without moving the text
// on screen, so these tests measure where Chapter 5 sits in the window.
const chapter5Top = (page: Page) =>
  page
    .locator('#chapter-5')
    .evaluate((section) => section.getBoundingClientRect().top);

/** Scrolls so the given edge of the timeline is this far below the window's top. */
const scrollTimelineEdgeTo = (
  page: Page,
  edge: 'top' | 'bottom',
  offset: number
) =>
  page.getByRole('region', { name: 'Apollo and Artemis missions' }).evaluate(
    (timeline, [side, distance]) => {
      window.scrollBy({
        top: timeline.getBoundingClientRect()[side] - distance,
        behavior: 'instant',
      });
    },
    [edge, offset] as const
  );

const mission = (page: Page, name: RegExp) =>
  page
    .getByRole('list', { name: 'Timeline progress' })
    .getByRole('button', { name });

/** Pins the timeline just below the top bar. */
async function showFirstMission(page: Page) {
  await scrollTimelineEdgeTo(page, 'top', 60);
  await expect(mission(page, /Apollo 8,/)).toHaveAttribute(
    'aria-current',
    'true'
  );
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page).toHaveURL(/#chapter-1$/);
});

test('should reach Chapter 5 with the Down key alone', async ({ page }) => {
  await scrollTimelineEdgeTo(page, 'top', 300);

  await expect(async () => {
    for (let i = 0; i < 20; i += 1) {
      await page.keyboard.press('ArrowDown');
    }
    expect(new URL(page.url()).hash).toBe('#chapter-5');
  }).toPass({ timeout: 20_000 });
});

test('should scroll down with the Down key after a click on a mission card', async ({
  page,
}) => {
  await showFirstMission(page);
  await page
    .getByRole('article')
    .filter({ hasText: 'Apollo 8 ·' })
    .click({ timeout: 5_000 });
  await page.locator('#chapter-5').evaluate((section) => {
    window.scrollBy({
      top: section.getBoundingClientRect().top + 500,
      behavior: 'instant',
    });
  });
  const before = await chapter5Top(page);

  await page.keyboard.press('ArrowDown');

  await expect.poll(() => chapter5Top(page)).toBeLessThan(before);
});

test('should move between missions from both ends of the timeline', async ({
  page,
}) => {
  await showFirstMission(page);
  await page.keyboard.press(']');
  await expect(mission(page, /Artemis II,/)).toHaveAttribute(
    'aria-current',
    'true'
  );
  await page.keyboard.press('ArrowLeft');
  await expect(mission(page, /Interlude/)).toHaveAttribute(
    'aria-current',
    'true'
  );
  await page.keyboard.press('[');
  await expect(mission(page, /Apollo 8,/)).toHaveAttribute(
    'aria-current',
    'true'
  );
  await page.keyboard.press('ArrowRight');
  await expect(mission(page, /Apollo 9,/)).toHaveAttribute(
    'aria-current',
    'true'
  );
});

test('should not pull the reader back once the timeline scrolls away', async ({
  page,
}) => {
  await scrollTimelineEdgeTo(page, 'bottom', 200);
  const before = await chapter5Top(page);

  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('[');
  // Down reaches the page after the keys above, so its scroll shows they ended.
  await page.keyboard.press('ArrowDown');

  await expect.poll(() => chapter5Top(page)).toBeLessThan(before);
});
