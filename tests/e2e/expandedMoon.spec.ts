import { test, expect, type Page } from '@playwright/test';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

async function openExpandedMoon(page: Page) {
  await page.goto('/');
  await page
    .getByRole('heading', { level: 4, name: 'Mare Imbrium' })
    .evaluate((heading) => {
      heading.scrollIntoView({ block: 'end', behavior: 'instant' });
    });
  // Set once the scene has loaded and taken over the canvas's touches.
  await expect(
    page
      .getByRole('group', {
        name: /^Interactive view of the Moon; use arrow keys/,
      })
      .locator('canvas')
  ).toHaveAttribute('style', /touch-action/);
  const expandButton = page.getByRole('button', {
    name: 'Expand the Moon to full screen',
  });
  await expandButton.click();
  const dialog = page.getByRole('dialog', { name: 'Explore the Moon' });
  const closeButton = dialog.getByRole('button', {
    name: 'Close expanded view',
  });
  await expect(closeButton).toBeFocused();
  return { expandButton, dialog, closeButton };
}

test('should return focus to the expand button when Escape closes the expanded Moon', async ({
  page,
}) => {
  const { expandButton, dialog } = await openExpandedMoon(page);

  await page.keyboard.press('Escape');

  await expect(dialog).toBeHidden();
  await expect(expandButton).toBeFocused();
});

test('should return focus to the expand button when the close button closes the expanded Moon', async ({
  page,
}) => {
  const { expandButton, dialog, closeButton } = await openExpandedMoon(page);

  await closeButton.click();

  await expect(dialog).toBeHidden();
  await expect(expandButton).toBeFocused();
});
