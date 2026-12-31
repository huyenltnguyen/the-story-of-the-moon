import { test, expect, type Page } from '@playwright/test';

const chapterTop = (page: Page, index: number) =>
  page
    .locator(`#chapter-${index}`)
    .evaluate((section) => section.getBoundingClientRect().top);

const scrollY = (page: Page) => page.evaluate(() => window.scrollY);

test('should open the chapter in a link and keep the address', async ({
  page,
}) => {
  await page.goto('/#chapter-6');

  await expect(
    page.getByRole('button', { name: /current chapter 6/i })
  ).toBeVisible();
  await expect
    .poll(async () => Math.abs(await chapterTop(page, 6)))
    .toBeLessThanOrEqual(5);
  expect(new URL(page.url()).hash).toBe('#chapter-6');
});

test('should return to the same place in Chapter 4 after a reload', async ({
  page,
}) => {
  await page.goto('/');
  await page.locator('#chapter-4').evaluate((section) => {
    const { top, height } = section.getBoundingClientRect();
    window.scrollTo({
      top: window.scrollY + top + height / 2,
      behavior: 'instant',
    });
  });
  await expect(page).toHaveURL(/#chapter-4$/);
  // A late font changes scrollY but leaves the text in place on screen.
  const before = await chapterTop(page, 4);

  await page.reload();

  await expect(
    page.getByRole('button', { name: /current chapter 4/i })
  ).toBeVisible();
  await expect
    .poll(async () => Math.abs((await chapterTop(page, 4)) - before))
    .toBeLessThanOrEqual(5);
});

test('should count every quick Shift+N press', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/#chapter-1$/);

  await page.keyboard.press('Shift+N');
  await page.keyboard.press('Shift+N');
  await page.keyboard.press('Shift+N');

  // The label and address are only final once the page has stopped there.
  await expect
    .poll(async () => Math.abs(await chapterTop(page, 4)))
    .toBeLessThanOrEqual(5);
  await expect(
    page.getByRole('button', { name: /current chapter 4/i })
  ).toBeVisible();
  await expect(page).toHaveURL(/#chapter-4$/);
});

test('should reach the chapter when the page changes height during the jump', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page).toHaveURL(/#chapter-1$/);

  await page.keyboard.press('4');
  await page.locator('#chapter-1').evaluate((section) => {
    section.style.paddingBottom = '600px';
  });

  await expect
    .poll(async () => Math.abs(await chapterTop(page, 4)))
    .toBeLessThanOrEqual(5);
});

test('should keep the place on the picture between chapters after two reloads', async ({
  page,
}) => {
  // A font that arrives between the measurements changes the page height.
  await page.route('**/*', (route) =>
    route.request().resourceType() === 'font' ? route.abort() : route.fallback()
  );
  await page.goto('/');
  await expect(page).toHaveURL(/#chapter-1$/);
  // The current chapter is read about a third of the way down the window.
  await page.locator('#main > :has(+ #chapter-4)').evaluate((picture) => {
    const { top, height } = picture.getBoundingClientRect();
    window.scrollBy({
      top: top + height / 2 - window.innerHeight * 0.35,
      behavior: 'instant',
    });
  });
  const before = await scrollY(page);

  for (let i = 0; i < 2; i += 1) {
    await page.reload();
    // The page starts saving its place just after it loads. A reload before
    // that reuses the earlier save, which would hide a lost place.
    await page.evaluate(
      () =>
        new Promise((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(resolve));
        })
    );
  }

  expect(Math.abs((await scrollY(page)) - before)).toBeLessThanOrEqual(5);
});
