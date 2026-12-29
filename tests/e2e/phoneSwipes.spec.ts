import { test, expect, type Locator, type Page } from '@playwright/test';

// Only real touch input scrolls the page; events dispatched from page scripts
// don't, so the swipes go through the DevTools protocol.
async function swipe(page: Page, target: Locator, dx: number, dy: number) {
  const box = await target.boundingBox();
  if (!box) {
    throw new Error('Expected the swipe target to be laid out.');
  }
  // Start a quarter of the way in, clear of the Moon's label and handles.
  const x = box.x + box.width * 0.25;
  const y = box.y + box.height * 0.7;
  const startsOnTarget = await target.evaluate(
    (element, point) =>
      element.contains(document.elementFromPoint(point.x, point.y)),
    { x, y }
  );
  expect(startsOnTarget).toBe(true);

  const session = await page.context().newCDPSession(page);
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x, y }],
  });
  const steps = 10;
  for (let step = 1; step <= steps; step += 1) {
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: x + (dx * step) / steps, y: y + (dy * step) / steps }],
    });
  }
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: [],
  });
  await session.detach();
}

const scrollY = (page: Page) => page.evaluate(() => window.scrollY);

const scrollToMiddle = (target: Locator) =>
  target.evaluate((element) => {
    element.scrollIntoView({ block: 'center', behavior: 'instant' });
  });

async function openMoon(page: Page) {
  await page.goto('/');
  await page
    .getByRole('heading', { level: 4, name: 'Mare Imbrium' })
    .evaluate((heading) => {
      heading.scrollIntoView({ block: 'end', behavior: 'instant' });
    });
  const moon = page.getByRole('group', {
    name: /^Interactive view of the Moon; use arrow keys/,
  });
  const canvas = moon.locator('canvas');
  // Set once the scene has loaded and taken over the canvas's touches.
  await expect(canvas).toHaveAttribute('style', /touch-action/);
  // The wrapper that fades the feature label in and out.
  const label = moon.locator('[aria-live="polite"]:not(.sr-only)');
  await expect(label).toHaveCSS('opacity', '1');
  return { canvas, label };
}

const opacity = (target: Locator) =>
  target.evaluate((element) => getComputedStyle(element).opacity);

for (const width of [320, 390]) {
  test.describe(`on a ${width}px phone`, () => {
    test.use({
      viewport: { width, height: 700 },
      hasTouch: true,
      isMobile: true,
      contextOptions: { reducedMotion: 'reduce' },
    });

    test('should scroll the page when a swipe up starts on the Moon', async ({
      page,
    }) => {
      const { canvas, label } = await openMoon(page);
      const before = await scrollY(page);

      await swipe(page, canvas, 0, -200);

      // Read once: a label that was hidden comes back by itself.
      expect(await opacity(label)).toBe('1');
      await expect.poll(() => scrollY(page)).toBeGreaterThan(before + 100);
    });

    test('should turn the Moon on a sideways swipe', async ({ page }) => {
      const { canvas, label } = await openMoon(page);

      await swipe(page, canvas, 160, 0);

      expect(await opacity(label)).toBe('0');
    });

    for (const name of ['Hertzsprung basin', 'Mare Orientale']) {
      test(`should scroll the page and leave the ${name} comparison alone on a swipe up`, async ({
        page,
      }) => {
        await page.goto('/');
        const slider = page.getByRole('slider', {
          name: `Compare ${name} original and topographic views`,
        });
        const frame = page.getByRole('figure', { name }).locator('div').first();
        await scrollToMiddle(frame);
        const before = await scrollY(page);

        await swipe(page, frame, 0, -200);

        await expect.poll(() => scrollY(page)).toBeGreaterThan(before + 100);
        await expect(slider).toHaveAttribute('aria-valuenow', '50');
      });
    }

    test('should move a comparison on a sideways swipe and on a tap', async ({
      page,
    }) => {
      await page.goto('/');
      const slider = page.getByRole('slider', {
        name: 'Compare Hertzsprung basin original and topographic views',
      });
      const frame = page
        .getByRole('figure', { name: 'Hertzsprung basin' })
        .locator('div')
        .first();
      await scrollToMiddle(frame);

      // From a quarter of the way in to about three quarters.
      const box = await frame.boundingBox();
      await swipe(page, frame, (box?.width ?? 0) / 2, 0);

      await expect
        .poll(async () => Number(await slider.getAttribute('aria-valuenow')))
        .toBeGreaterThan(70);

      await slider.blur();
      await frame.tap({
        position: { x: (box?.width ?? 0) * 0.25, y: (box?.height ?? 0) / 2 },
      });

      await expect
        .poll(async () => Number(await slider.getAttribute('aria-valuenow')))
        .toBeLessThan(30);
      await expect(slider).toBeFocused();
    });

    test('should turn the expanded Moon on a vertical swipe', async ({
      page,
    }) => {
      await openMoon(page);
      await page
        .getByRole('button', { name: 'Expand the Moon to full screen' })
        .tap();
      const dialog = page.getByRole('dialog', { name: 'Explore the Moon' });
      const canvas = dialog.locator('canvas');
      await expect(canvas).toHaveAttribute('style', /touch-action: none/);
      const scene = dialog.getByRole('group', {
        name: /^Interactive view of the Moon/,
      });
      // Only the arrow keys announce the view, and Left changes no latitude,
      // so a different latitude afterwards comes from the swipe.
      const announcement = dialog.locator('[aria-live="polite"]');
      const readLatitude = async () => {
        const previous = await announcement.textContent();
        await scene.press('ArrowLeft');
        await expect(announcement).not.toHaveText(previous ?? '', {
          useInnerText: false,
        });
        await expect(announcement).toContainText('Viewing');
        return (await announcement.textContent())?.split(' ')[1];
      };
      const before = await readLatitude();

      await swipe(page, canvas, 0, -120);

      expect(await readLatitude()).not.toBe(before);
    });
  });
}
