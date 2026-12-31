import { test, expect } from '@playwright/test';

// This file checks the space a scrollbar takes up. Playwright hides scrollbars,
// and on a Mac they can float over the page without taking any space.
test.use({
  launchOptions: {
    ignoreDefaultArgs: ['--hide-scrollbars'],
    args: ['--disable-features=OverlayScrollbar'],
  },
});

const overflowY = () => getComputedStyle(document.documentElement).overflowY;

test('should lock and restore viewport scroll around an open dialog', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 700 });
  await page.goto('/');

  // Baseline: the viewport scrolls normally before the dialog opens.
  await expect.poll(() => page.evaluate(overflowY)).not.toBe('hidden');

  await page.getByRole('button', { name: /open settings/i }).click();
  await expect(page.getByRole('dialog', { name: /settings/i })).toBeVisible();

  // While open, the scroll container (html) is locked.
  await expect.poll(() => page.evaluate(overflowY)).toBe('hidden');

  // And wheel input does not move the page.
  const beforeScroll = await page.evaluate(() => window.scrollY);
  await page.mouse.wheel(0, 600);
  expect(await page.evaluate(() => window.scrollY)).toBe(beforeScroll);

  await page.getByRole('button', { name: /close settings/i }).click();
  await expect(page.getByRole('dialog', { name: /settings/i })).toBeHidden();

  // After close, the lock is released.
  await expect.poll(() => page.evaluate(overflowY)).not.toBe('hidden');
});

test('should keep the top bar still when a dialog opens beside a visible scrollbar', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const settingsLeft = () =>
    page
      .getByRole('button', { name: /open settings/i, includeHidden: true })
      .evaluate((button) => button.getBoundingClientRect().left);
  expect(
    await page.evaluate(
      () => window.innerWidth - document.documentElement.clientWidth
    )
  ).toBeGreaterThan(0);
  const before = await settingsLeft();

  await page.getByRole('button', { name: /open settings/i }).click();
  await expect(page.getByRole('dialog', { name: /settings/i })).toBeVisible();

  expect(await settingsLeft()).toBe(before);
});
