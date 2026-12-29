import { test, expect, type Locator, type Page } from '@playwright/test';

type CountedCanvas = HTMLCanvasElement & { drawCount?: number };

// Counts WebGL draw calls on each canvas.
async function countDraws(page: Page) {
  await page.addInitScript(() => {
    const prototype = WebGL2RenderingContext.prototype;
    for (const name of ['drawArrays', 'drawElements'] as const) {
      const draw = prototype[name] as (...args: number[]) => void;
      prototype[name] = function (
        this: WebGL2RenderingContext,
        ...args: number[]
      ) {
        const canvas = this.canvas as CountedCanvas;
        canvas.drawCount = (canvas.drawCount ?? 0) + 1;
        draw.apply(this, args);
      };
    }
  });
}

const drawCount = (canvas: Locator) =>
  canvas.evaluate((element: CountedCanvas) => element.drawCount ?? 0);

/** Draw calls made over about a second. */
async function drawsInASecond(canvas: Locator) {
  const before = await drawCount(canvas);
  await canvas.page().waitForTimeout(1000);
  return (await drawCount(canvas)) - before;
}

// Waits until the canvas has drawn and then stayed still for half a second.
async function settle(canvas: Locator) {
  await expect
    .poll(
      async () => {
        const before = await drawCount(canvas);
        await canvas.page().waitForTimeout(500);
        return before > 0 && (await drawCount(canvas)) === before;
      },
      { timeout: 30_000 }
    )
    .toBe(true);
}

async function openMoons(page: Page) {
  await countDraws(page);
  const texture = page.waitForResponse(/\/moon\/moon-2k\./);
  await page.goto('/');
  await page
    .getByRole('heading', { level: 4, name: 'Mare Imbrium' })
    .evaluate((heading) => {
      heading.scrollIntoView({ block: 'center', behavior: 'instant' });
    });
  await (await texture).finished();
  return page
    .getByRole('group', {
      name: /^Interactive view of the Moon; use arrow keys/,
    })
    .locator('canvas');
}

async function expectToDrawOnlyWhileDragged(canvas: Locator) {
  const page = canvas.page();
  await settle(canvas);
  expect(await drawsInASecond(canvas)).toBe(0);

  const box = await canvas.boundingBox();
  if (!box) {
    throw new Error('Expected the Moon to be laid out.');
  }
  const x = box.x + box.width * 0.25;
  const y = box.y + box.height * 0.7;
  await page.mouse.move(x, y);
  const resting = await drawCount(canvas);
  await page.mouse.down();
  await page.mouse.move(x + 80, y, { steps: 5 });
  await expect.poll(() => drawCount(canvas)).toBeGreaterThan(resting);

  // Still pressed: the glide ends, and the next move draws again.
  await settle(canvas);
  const held = await drawCount(canvas);
  await page.mouse.move(x + 120, y, { steps: 3 });
  await expect.poll(() => drawCount(canvas)).toBeGreaterThan(held);
  await page.mouse.up();
}

test('should draw the inline Moon only while it changes', async ({ page }) => {
  const canvas = await openMoons(page);

  await expectToDrawOnlyWhileDragged(canvas);
});

test('should draw the expanded Moon only while it changes', async ({
  page,
}) => {
  await openMoons(page);
  await page
    .getByRole('button', { name: 'Expand the Moon to full screen' })
    .click();
  const canvas = page
    .getByRole('dialog', { name: 'Explore the Moon' })
    .locator('canvas');

  await expectToDrawOnlyWhileDragged(canvas);
});
