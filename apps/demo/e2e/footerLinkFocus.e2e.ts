// The link of a footer line in the full page mode, as a keyboard reaches it. The Web Components draw the line through
// a slot, so its link stays an element of the page: Tab and Shift and Tab reach it in its place, and go on round the
// chat from it, never to the page behind, whatever the footer ends in.

import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// Opens the full page chat with a privacy note at its foot, followed by `after`. The question box takes the focus, with
// Send disabled.
async function openChat(page: Page, after = '') {
  await page.goto('/elements.html');
  const chat = page.locator('aiconnect-chat[variant="page"]');
  await chat.evaluate((element, html) => {
    element.insertAdjacentHTML('beforeend',
      `<div slot="footer">Read our <a href="/privacy">privacy policy</a>.${html}</div>`);
  }, after);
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

// What a footer may end in that Tab can't reach.
const UNREACHABLE = {
  'a hidden link': '<a href="/app" hidden>Get the app</a>',
  'a link with visibility: hidden': '<a href="/app" style="visibility: hidden">Get the app</a>',
  'a disabled field': '<input aria-label="Code" disabled>',
};

for (const [name, html] of Object.entries(UNREACHABLE)) {
  test(`Tab and Shift and Tab go round a footer that ends in ${name}`, async ({ page }) => {
    const { link, dialog } = await openChat(page, html);
    await page.keyboard.press('Tab');
    await expect(link).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(dialog.getByRole('button').first()).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(link).toBeFocused();
  });
}

test('Tab and Shift and Tab go round a footer that ends in closed details', async ({ page }) => {
  const { link, dialog } = await openChat(page, '<details><summary>More</summary><a href="/terms">Terms</a></details>');
  const summary = page.locator('summary', { hasText: 'More' });
  await link.focus();
  await page.keyboard.press('Tab');
  await expect(summary).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button').first()).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(summary).toBeFocused();
});
