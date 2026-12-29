import { test, expect } from '@playwright/test';

test('should load every font from the site itself', async ({
  page,
  baseURL,
}) => {
  const outsideRequests: string[] = [];
  // Answer for other hosts, so the test needs no internet connection.
  await page.route(
    (url) => url.protocol.startsWith('http') && url.origin !== baseURL,
    (route) => {
      outsideRequests.push(route.request().url());
      return route.abort();
    }
  );

  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

  await expect
    .poll(() =>
      page.evaluate(() =>
        [...document.fonts]
          .filter((font) => font.status === 'loaded')
          .map((font) => `${font.family} ${font.weight} ${font.style}`)
      )
    )
    .toEqual(
      expect.arrayContaining([
        'Lato 400 normal',
        'Lato 400 italic',
        'Lato 700 normal',
        'JetBrains Mono 400 normal',
        'JetBrains Mono 700 normal',
      ])
    );
  expect(outsideRequests).toEqual([]);
});
