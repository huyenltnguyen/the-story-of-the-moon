import { test, expect, type Page } from '@playwright/test';

const WIDTHS = [320, 390, 600, 768, 900, 1800];
const DIAGRAMS = [
  'The giant-impact hypothesis in four stages.',
  'How the lunar magma ocean cooled, in four stages.',
  'Oxygen isotope fingerprint',
];

async function openAt(page: Page, width: number) {
  await page.setViewportSize({ width, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page).toHaveURL(/#chapter-1$/);
  await page.evaluate(() => document.fonts.ready);
}

for (const width of WIDTHS) {
  test(`should show whole, readable text in the diagrams at ${width}px`, async ({
    page,
  }) => {
    await openAt(page, width);

    for (const name of DIAGRAMS) {
      const labels = await page
        .getByRole('figure', { name })
        .locator('svg text')
        .evaluateAll((texts) =>
          (texts as SVGTextElement[])
            .filter(
              (text) =>
                getComputedStyle(text.closest('g') ?? text).opacity !== '0'
            )
            .map((text) => {
              const { left, right, top, bottom } = text.getBoundingClientRect();
              const scale = text.getScreenCTM()!.a;
              const fontSize = parseFloat(getComputedStyle(text).fontSize);
              return {
                text: text.textContent,
                size: fontSize * scale,
                left,
                right,
                top,
                bottom,
              };
            })
        );
      expect(labels.length).toBeGreaterThan(0);

      for (const label of labels) {
        expect(label.size, label.text!).toBeGreaterThanOrEqual(12);
        expect(label.left, label.text!).toBeGreaterThanOrEqual(0);
        expect(label.right, label.text!).toBeLessThanOrEqual(width);

        const overlapping = labels.filter(
          (other) =>
            other !== label &&
            other.left < label.right &&
            other.right > label.left &&
            other.top < label.bottom &&
            other.bottom > label.top
        );
        expect(overlapping, label.text!).toEqual([]);
      }
    }
  });
}

test('should show the year in every mission header on a narrow phone', async ({
  page,
}) => {
  await openAt(page, 320);

  const cutOff = await page
    .getByRole('region', { name: 'Apollo and Artemis missions' })
    .locator('header')
    .evaluateAll((headers) =>
      headers
        .filter((header) => header.scrollWidth > header.clientWidth)
        .map((header) => header.textContent)
    );
  expect(cutOff).toEqual([]);
});

// The view is narrow on phones, and again where the two columns start.
for (const width of [320, 390, 900]) {
  test(`should show the longest names on the Moon in full at ${width}px`, async ({
    page,
  }) => {
    await openAt(page, width);
    const moon = page.getByRole('group', {
      name: /Interactive view of the Moon/,
    });

    for (const name of ['Oceanus Procellarum', 'South Pole-Aitken basin']) {
      await page
        .getByRole('heading', { name, exact: true })
        .evaluate((heading) => heading.scrollIntoView({ block: 'center' }));
      const label = moon.getByText(name);
      await expect(label).toBeVisible();

      await expect(async () => {
        const view = (await moon.boundingBox())!;
        const box = (await label.boundingBox())!;
        expect(box.x).toBeGreaterThan(view.x + view.width / 2);
        expect(box.x + box.width).toBeLessThanOrEqual(view.x + view.width);
      }).toPass();
    }
  });
}
