// The lightbox of a question's images as a keyboard reaches it over the full page chat, which keeps the focus inside
// too: Tab and Shift and Tab go round the lightbox alone, never to the chat under it.

import { expect, test } from '@playwright/test';

const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64',
);

test('Tab and Shift and Tab go round the lightbox over the full page chat', async ({ page }) => {
  await page.goto('/?module=page&attachments');
  await page.locator('.aic-launcher').click();
  await page.locator('.aic-composer input[type="file"]').setInputFiles(
    ['front.png', 'back.png'].map((name) => ({ name, mimeType: 'image/png', buffer: PIXEL })),
  );
  const field = page.locator('.aic-field-input');
  await field.fill('Which book has these covers?');
  await field.press('Enter');
  await page.getByRole('button', { name: 'Open the image: front.png' }).click();
  const [close, previous, next] = ['Close', 'Previous image', 'Next image']
    .map((name) => page.locator('.aic-lightbox').getByRole('button', { name }));
  await expect(close).toBeFocused();
  for (const control of [previous, next, close]) {
    await page.keyboard.press('Tab');
    await expect(control).toBeFocused();
  }
  for (const control of [next, previous, close]) {
    await page.keyboard.press('Shift+Tab');
    await expect(control).toBeFocused();
  }
});
