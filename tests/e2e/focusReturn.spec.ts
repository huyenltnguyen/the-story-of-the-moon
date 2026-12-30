import { test, expect, type Page } from '@playwright/test';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

const isFocusIn = (id: string) =>
  document.getElementById(id)?.contains(document.activeElement);

async function openChapterMenu(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: /open chapter list/i }).click();
  await expect(page.getByRole('button', { name: /\b1\. / })).toBeFocused();
}

test('should keep Tab in the chapter chosen from the menu', async ({
  page,
}) => {
  await openChapterMenu(page);

  await page.getByRole('button', { name: /\b5\. / }).click();
  await expect(page.locator('#chapter-5')).toBeFocused();
  await page.keyboard.press('Tab');

  expect(await page.evaluate(isFocusIn, 'chapter-5')).toBe(true);
});

test('should return focus to the menu button when Escape closes the menu', async ({
  page,
}) => {
  await openChapterMenu(page);

  await page.keyboard.press('Escape');

  await expect(page.getByRole('button', { name: /\b1\. / })).toBeHidden();
  await expect(
    page.getByRole('button', { name: /open chapter list/i })
  ).toBeFocused();
});

test('should close the menu when Tab moves past the last chapter', async ({
  page,
}) => {
  await openChapterMenu(page);
  const lastChapter = page.getByRole('button', { name: /\b7\. / });

  await lastChapter.focus();
  await page.keyboard.press('Tab');

  await expect(lastChapter).toBeHidden();
  expect(await page.evaluate(isFocusIn, 'main')).toBe(true);
});

test('should return to the reading place when the shortcuts close', async ({
  page,
}) => {
  await page.goto('/#chapter-5');
  const legendButton = page
    .locator('#chapter-5')
    .getByRole('button', { name: /mars/i });
  await legendButton.focus();
  // The reader scrolls on, which leaves the focused button behind.
  await page.evaluate(() => {
    window.scrollBy({ top: 1500, behavior: 'instant' });
  });
  const scrollY = await page.evaluate(() => window.scrollY);

  await page.keyboard.press('?');
  await expect(
    page.getByRole('dialog', { name: 'Keyboard shortcuts' })
  ).toBeVisible();
  await page.keyboard.press('Escape');

  await expect(legendButton).toBeFocused();
  expect(await page.evaluate(() => window.scrollY)).toBe(scrollY);
});
