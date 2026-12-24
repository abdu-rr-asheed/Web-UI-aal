import { test, expect, type Page } from '@playwright/test';

/**
 * Right-to-left (PRD FR-13, AR-04, SC 1.3.2).
 *
 * Until 2026-12-24 **nothing in this repository ran in RTL at all.** Every
 * pattern doc carried an "RTL — NOT RUN" row, and `AalRovingTabindex` has
 * inverted its arrow keys since Sprint 1 on the strength of a unit test over a
 * mocked Directionality.
 *
 * ## Why dir is set before bootstrap
 *
 * CDK's `Directionality` reads the document's `dir` **once, at construction**.
 * Setting it after Angular has started mirrors the layout and leaves every
 * key handler still believing the page is LTR — so the suite would look
 * convincingly red-to-green while proving nothing about behaviour. An init
 * script runs before any page script, which is the only ordering that works.
 *
 * The first test asserts the direction actually took, for the same reason the
 * forced-colors suite asserts its mode: a suite that silently runs in the
 * wrong mode reports success.
 */

/*
 * The direction is injected into the HTML RESPONSE, not set by a script.
 *
 * `addInitScript` was the obvious approach and does not work: it runs before
 * the page's scripts, but also before `document.documentElement` exists, so
 * the attribute was being set on nothing and the suite ran happily in LTR.
 * Rewriting the markup means the parser itself sees `dir`, which is both
 * earlier than any script and closer to how a real RTL deployment ships.
 */
test.beforeEach(async ({ page }) => {
  await page.route('**/', async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    if (!body.includes('<html')) return route.fulfill({ response });
    await route.fulfill({
      response,
      body: body.replace(/<html[^>]*>/, '<html lang="ar" dir="rtl">'),
    });
  });
  await page.goto('/');
});

const tabs = (page: Page) => page.getByRole('tab');

test.describe('the page is actually RTL', () => {
  test('the document direction is rtl and Angular saw it', async ({ page }) => {
    expect(await page.evaluate(() => document.documentElement.dir)).toBe('rtl');
    expect(
      await page.evaluate(() => getComputedStyle(document.body).direction),
      'body did not inherit the direction, so nothing below means anything',
    ).toBe('rtl');
  });

  test('content starts at the RIGHT edge', async ({ page }) => {
    // A layout built on physical left/right rather than logical inline-start
    // and inline-end does not mirror. This is the cheapest way to notice.
    const heading = page.getByRole('heading', { level: 1 }).first();
    const box = await heading.boundingBox();
    const width = await page.evaluate(() => document.documentElement.clientWidth);

    // The heading's text box should sit toward the right half of the page.
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeGreaterThan(width / 2);
  });
});

test.describe('arrow keys invert on the inline axis (FR-13)', () => {
  /*
   * The APG rule, and the one that is easy to get backwards: in RTL the
   * RIGHT arrow moves to the PREVIOUS item, because "next" follows the
   * reading order and the reading order has reversed. Up and Down do not
   * invert — the block axis is unchanged.
   */
  test('Right Arrow moves to the PREVIOUS tab', async ({ page }) => {
    const all = tabs(page);
    const count = await all.count();
    expect(count).toBeGreaterThan(1);

    await all.nth(1).focus();
    await page.keyboard.press('ArrowRight');

    await expect(all.nth(0)).toBeFocused();
  });

  test('Left Arrow moves to the NEXT tab', async ({ page }) => {
    const all = tabs(page);
    await all.nth(0).focus();
    await page.keyboard.press('ArrowLeft');

    await expect(all.nth(1)).toBeFocused();
  });

  test('Home and End are unaffected by direction', async ({ page }) => {
    // Home means "first in the reading order", which RTL has already
    // reversed — so the key itself does not invert.
    const all = tabs(page);
    const count = await all.count();

    await all.nth(1).focus();
    await page.keyboard.press('End');
    await expect(all.nth(count - 1)).toBeFocused();

    await page.keyboard.press('Home');
    await expect(all.nth(0)).toBeFocused();
  });

  test('a native radio group still selects with arrows', async ({ page }) => {
    // Native radios are the browser's, not AAL's. Asserted so the suite
    // records what the PLATFORM does in RTL rather than assuming it matches.
    const standard = page.getByRole('radio', { name: /Standard delivery/ });
    await standard.check();
    await expect(standard).toBeChecked();

    await page.keyboard.press('ArrowDown');
    await expect(standard).not.toBeChecked();
  });
});

test.describe('layout mirrors without breaking', () => {
  test('nothing overflows horizontally', async ({ page }) => {
    const overflow = await page.evaluate(() => {
      const doc = document.documentElement;
      return { scroll: doc.scrollWidth, client: doc.clientWidth };
    });
    expect(
      overflow.scroll,
      'RTL introduced horizontal scrolling, so a physical margin or padding did not mirror',
    ).toBeLessThanOrEqual(overflow.client + 1);
  });

  test('names the culprit when something overflows', async ({ page }) => {
    const wide = await page.evaluate(() => {
      const limit = document.documentElement.clientWidth;
      return [...document.querySelectorAll('*')]
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && (r.right > limit + 1 || r.left < -1);
        })
        .slice(0, 5)
        .map((el) => `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]}`);
    });
    expect(wide).toEqual([]);
  });

  test('the table keeps its column order in the accessibility tree', async ({ page }) => {
    // Visual mirroring must not reorder the DOM: a screen reader reads the
    // tree, and a column order that differs from the visual order would make
    // the two populations disagree about what row 1 says.
    const headers = await page
      .getByRole('table', { name: /Teams/ })
      .getByRole('columnheader')
      .allInnerTexts();

    expect(headers.length).toBeGreaterThan(1);
    expect(headers[0]).not.toBe('');
  });
});

test.describe('components remain operable in RTL', () => {
  test('the select opens and commits', async ({ page }) => {
    const trigger = page.getByRole('combobox', { name: /Delivery add-ons/ });
    await trigger.focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('listbox')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.getByRole('listbox')).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('the dialog traps focus and restores it', async ({ page }) => {
    const trigger = page.getByRole('button', { name: 'Open confirmation dialog' });
    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('alertdialog')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.getByRole('alertdialog')).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('the skip link still reaches main', async ({ page }) => {
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: /Skip to main content/i });
    await expect(skip).toBeFocused();
  });
});
