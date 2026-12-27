// The link of a footer line in the full page mode, as a keyboard reaches it. The Web Components draw the line through
// a slot, so its link stays an element of the page: Tab and Shift and Tab reach it in its place, and go on round the
// chat from it, never to the page behind.

import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// Opens the full page chat with a privacy note at its foot, after which the page hides a link. The question box takes
// the focus, with Send disabled.
async function openChat(page: Page) {
  await page.goto('/elements.html');
  const chat = page.locator('aiconnect-chat[variant="page"]');
  await chat.evaluate((element) => {
    element.insertAdjacentHTML('beforeend', '<p slot="footer">Read our <a href="/privacy">privacy policy</a>.'
      + '<a href="/app" hidden>Get the app</a></p>');
  });
  await chat.locator('.aic-launcher').click();
  const field = chat.getByRole('textbox', { name: 'Ask a question' });
  await expect(field).toBeFocused();
  return { field, link: chat.getByRole('link', { name: 'privacy policy' }), dialog: chat.getByRole('dialog') };
}

test('Tab goes from the question box to the footer\'s link, then round to the first control', async ({ page }) => {
  const { field, link, dialog } = await openChat(page);
  await page.keyboard.press('Tab');
  await expect(link).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button').first()).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(link).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(field).toBeFocused();
});
