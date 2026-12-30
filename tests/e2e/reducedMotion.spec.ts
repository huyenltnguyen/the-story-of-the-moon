import { test, expect, type Page } from '@playwright/test';

const afterTwoFrames = (page: Page) =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      })
  );

const runningAnimations = (page: Page) =>
  page.evaluate(
    () =>
      document
        .getAnimations()
        .filter((animation) => animation.playState === 'running').length
  );

const motionSettings = [
  {
    name: 'the animations switch off',
    apply: (page: Page) =>
      page.addInitScript(() =>
        localStorage.setItem('story.animationsEnabled', 'false')
      ),
  },
  {
    name: 'the system set to reduce motion',
    apply: (page: Page) => page.emulateMedia({ reducedMotion: 'reduce' }),
  },
];

for (const { name, apply } of motionSettings) {
  test(`should jump to a chapter at once with ${name}`, async ({ page }) => {
    await apply(page);
    await page.goto('/');
    await expect(page).toHaveURL(/#chapter-1$/);
    // Fonts that arrive after the jump would move the text.
    await page.evaluate(() => document.fonts.ready);

    await page.keyboard.press('5');
    await afterTwoFrames(page);

    // Read once, because a smooth jump would also arrive in the end.
    const top = await page
      .locator('#chapter-5')
      .evaluate((section) => section.getBoundingClientRect().top);
    expect(Math.abs(top)).toBeLessThanOrEqual(5);
    await expect(page.locator('#chapter-5')).toBeFocused();
    await expect(page).toHaveURL(/#chapter-5$/);
  });
}

test('should animate the illustrations only while they are on screen', async ({
  page,
}) => {
  await page.goto('/');
  const illustrations = [
    page.getByRole('figure', { name: /giant-impact hypothesis/i }),
    page.getByRole('figure', { name: /lunar magma ocean cooled/i }),
    page.getByRole('img', { name: /softly blinking stars/i }),
  ];

  for (const illustration of illustrations) {
    await illustration.evaluate((element) =>
      element.scrollIntoView({ behavior: 'instant', block: 'center' })
    );
    await expect.poll(() => runningAnimations(page)).toBeGreaterThan(0);

    await page.locator('#chapter-4').evaluate((section) => {
      const { top, height } = section.getBoundingClientRect();
      window.scrollBy({ top: top + height / 2, behavior: 'instant' });
    });
    await expect.poll(() => runningAnimations(page)).toBe(0);
  }
});
