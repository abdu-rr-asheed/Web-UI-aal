import { test, expect } from '@playwright/test';

/**
 * Accordion — keyboard conformance in a real browser (PRD TR-02, TR-04, §9.9).
 *
 * Two things are only observable here:
 *
 *   - **Heading navigation.** The accordion's claim to exist, rather than
 *     being a stack of disclosures, is that its sections are real headings a
 *     screen-reader user can step through. jsdom can confirm the elements are
 *     headings; only the computed tree confirms the browser agrees.
 *   - **Tab order.** jsdom has none, so "every header is its own tab stop"
 *     cannot be asserted there except as a proxy.
 *
 * One describe per row of the APG Accordion interaction table.
 */

const header = (page: import('@playwright/test').Page, name: string) =>
  page.getByRole('button', { name: new RegExp(name) });

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test.describe('sections are headings in the computed tree (SC 1.3.1, 2.4.6)', () => {
  test('each section header is exposed as a heading', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Delivery address', level: 3 })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Payment', level: 3 })).toBeVisible();
  });

  test('the heading contains the button, rather than being one', async ({ page }) => {
    // A heading with a click handler would hold both roles and drop out of
    // the heading navigation the pattern exists for.
    const snapshot = await page.getByRole('heading', { name: 'Payment', level: 3 }).ariaSnapshot();
    expect(snapshot).toContain('button');
  });
});

test.describe('Enter and Space — toggle the section', () => {
  test('Enter expands and exposes the region', async ({ page }) => {
    const h = header(page, 'Delivery address');
    await h.focus();
    await page.keyboard.press('Enter');

    await expect(h).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('region', { name: /Delivery address/ })).toBeVisible();
  });

  test('Space toggles it back', async ({ page }) => {
    const h = header(page, 'Delivery address');
    await h.focus();
    await page.keyboard.press('Enter');
    await expect(h).toHaveAttribute('aria-expanded', 'true');

    await page.keyboard.press(' ');

    await expect(h).toHaveAttribute('aria-expanded', 'false');
  });

  test('no region is exposed while collapsed', async ({ page }) => {
    await expect(page.getByRole('region', { name: /Gift options/ })).toHaveCount(0);
  });
});

test.describe('Down and Up Arrow — move between headers', () => {
  test('Down moves to the next header and wraps', async ({ page }) => {
    await header(page, 'Delivery address').focus();

    await page.keyboard.press('ArrowDown');
    await expect(header(page, 'Payment')).toBeFocused();

    await page.keyboard.press('ArrowDown');
    await expect(header(page, 'Gift options')).toBeFocused();

    await page.keyboard.press('ArrowDown');
    await expect(header(page, 'Delivery address')).toBeFocused();
  });

  test('Up moves back and wraps', async ({ page }) => {
    await header(page, 'Delivery address').focus();

    await page.keyboard.press('ArrowUp');

    await expect(header(page, 'Gift options')).toBeFocused();
  });
});

test.describe('Home and End — first and last header', () => {
  test('End jumps to the last header', async ({ page }) => {
    await header(page, 'Delivery address').focus();
    await page.keyboard.press('End');
    await expect(header(page, 'Gift options')).toBeFocused();
  });

  test('Home jumps to the first', async ({ page }) => {
    await header(page, 'Gift options').focus();
    await page.keyboard.press('Home');
    await expect(header(page, 'Delivery address')).toBeFocused();
  });
});

test.describe('every header is its own tab stop (SC 2.4.3)', () => {
  test('Tab moves from one header to the next when all are collapsed', async ({ page }) => {
    // The opposite of Tabs, deliberately: accordion sections are independent
    // regions, not settings of one widget.
    await header(page, 'Delivery address').focus();

    await page.keyboard.press('Tab');

    await expect(header(page, 'Payment')).toBeFocused();
  });

  test('Tab enters an expanded panel before reaching the next header', async ({ page }) => {
    // The content the user just revealed must be reachable without a mouse,
    // and it must come before the next section in the reading order.
    const h = header(page, 'Payment');
    await h.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('textbox', { name: /Card number/ })).toBeVisible();

    await page.keyboard.press('Tab');

    await expect(page.getByRole('textbox', { name: /Card number/ })).toBeFocused();
  });
});

test.describe('arrow keys inside a panel belong to the content', () => {
  test('are not intercepted while a field is focused', async ({ page }) => {
    // Swallowing Home while someone is editing a text field would be its own
    // defect.
    await header(page, 'Payment').focus();
    await page.keyboard.press('Enter');

    const field = page.getByRole('textbox', { name: /Card number/ });
    await field.focus();
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowUp');

    await expect(field).toBeFocused();
  });
});

test.describe('collapsing keeps the content, not just the markup', () => {
  test('what the user typed survives a collapse and re-expand', async ({ page }) => {
    // An accordion section very often holds a part-completed form. Destroying
    // it because the user collapsed the section is a real failure and a much
    // less obvious one than a panel that is merely hidden.
    const h = header(page, 'Payment');
    await h.focus();
    await page.keyboard.press('Enter');

    const field = page.getByRole('textbox', { name: /Card number/ });
    await field.fill('4242424242424242');

    await h.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('textbox', { name: /Card number/ })).toBeHidden();

    await page.keyboard.press('Enter');

    await expect(page.getByRole('textbox', { name: /Card number/ })).toHaveValue('4242424242424242');
  });
});
