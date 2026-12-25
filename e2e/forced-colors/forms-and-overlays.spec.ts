import { test, expect, type Page } from '@playwright/test';

/**
 * Forced colours for the components `navigation.spec.ts` does not reach
 * (PRD AR-19, TR-10): Text Field, Choice, Select and Dialog.
 *
 * Those four between them account for half the MUST set, and every one of them
 * ships a `@media (forced-colors: active)` block that nothing verified. A CSS
 * rule nobody runs is indistinguishable from a CSS rule nobody wrote.
 *
 * What the mode actually breaks: the OS replaces every author colour, and
 * **`box-shadow` and `background-image` are not rendered at all**. Any state
 * distinguished by either disappears outright unless a real border, outline or
 * glyph replaces it.
 *
 * Chromium-only — Playwright emulates `forced-colors` nowhere else. A genuine
 * coverage limit, recorded rather than papered over.
 */

test.beforeEach(async ({ page }) => {
  // playwright.config.ts sets forcedColors on this project, but in Playwright
  // 1.62 that option does not reach the default `page` fixture (D-007). The
  // first test below asserts the mode actually took effect, because a
  // forced-colors block is simply inert outside the mode — a suite running in
  // normal rendering has nothing to trip over and reports green.
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/');
});

const style = (page: Page, selector: string, property: string) =>
  page.evaluate(
    ([sel, prop]) => {
      const el = document.querySelector(sel);
      return el ? getComputedStyle(el).getPropertyValue(prop) : null;
    },
    [selector, property] as const,
  );

test('the emulation is active, so the rest of this file means something', async ({ page }) => {
  expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);
});

test.describe('Choice — the OS draws the real control (AR-19)', () => {
  /*
   * The single strongest reason AAL keeps a native input rather than building
   * a checkbox out of divs. Normally the input is `opacity: 0` and a styled
   * span draws it; in forced colours that span is hidden and the real input is
   * made visible again, because the OS renders native checkboxes and radios
   * itself. A CSS-only indicator would simply vanish, taking the checked state
   * with it.
   */
  test('the decorative indicator is hidden', async ({ page }) => {
    expect(await style(page, '.aal-choice__indicator', 'display')).toBe('none');
  });

  test('the native input is made visible again, at a real size', async ({ page }) => {
    const box = await page
      .getByRole('checkbox', { name: /Email me about order updates/ })
      .boundingBox();

    expect(await style(page, '.aal-choice__input', 'opacity')).toBe('1');
    expect(box?.width ?? 0).toBeGreaterThan(0);
    expect(box?.height ?? 0).toBeGreaterThan(0);
  });

  test('the switch track is hidden so its native input shows through', async ({ page }) => {
    expect(await style(page, '.aal-switch__track', 'display')).toBe('none');
  });

  test('a radio stays operable and reports its state', async ({ page }) => {
    const radio = page.getByRole('radio', { name: /Express delivery/ });
    await radio.check();
    await expect(radio).toBeChecked();
  });
});

test.describe('Text Field — the control keeps a boundary', () => {
  test('the input has a rendered border rather than only a background', async ({ page }) => {
    // Background colour is replaced wholesale, so a field distinguished only by
    // its fill becomes indistinguishable from the page behind it.
    const width = await style(page, '.aal-field__control', 'border-top-width');
    expect(Number.parseFloat(width ?? '0')).toBeGreaterThan(0);
  });

  test('the error icon is a glyph, not a background image', async ({ page }) => {
    // background-image is not rendered at all in this mode, so an icon drawn
    // that way disappears and the error reverts to colour-only (AR-13).
    const field = page.getByRole('textbox', { name: /Email address/ });
    await field.click();
    await field.fill('not-an-email');
    await field.blur();

    // Retrying, for the same reason as the select tick below: `toBeVisible`
    // waits for the element, not for its text.
    const icon = page.locator('.aal-field__error-icon').first();
    await expect(icon).toBeVisible();
    await expect(icon).not.toBeEmpty();
  });
});

test.describe('Select — the popup is distinguishable from the page', () => {
  test('the trigger keeps a border', async ({ page }) => {
    const width = await style(page, '.aal-select__trigger', 'border-top-width');
    expect(Number.parseFloat(width ?? '0')).toBeGreaterThan(0);
  });

  test('the open listbox keeps a border, so it does not merge into the page', async ({ page }) => {
    await page.getByRole('combobox', { name: /Delivery add-ons/ }).click();
    await expect(page.getByRole('listbox')).toBeVisible();

    const width = await style(page, '.aal-select__listbox', 'border-top-width');
    expect(Number.parseFloat(width ?? '0')).toBeGreaterThan(0);
  });

  test('the selected option is marked by a glyph, not only a background', async ({ page }) => {
    const trigger = page.getByRole('combobox', { name: /Delivery add-ons/ });
    await trigger.click();
    // Scoped to the OPEN listbox: an unscoped getByRole('option') also matches
    // the native <select>'s options elsewhere on the page, which are not
    // visible and never will be.
    const option = page.getByRole('listbox').getByRole('option').first();
    await option.click();

    // A RETRYING assertion, not `await check.textContent()`.
    //
    // The one-shot read passed on Windows and failed on Ubuntu: it reads once,
    // immediately after the click, and Angular may not have re-rendered the
    // tick yet. Nothing about the component is slower there — the test simply
    // had no tolerance for when the frame lands.
    //
    // This repository has already paid for this once: e2e/keyboard/select.spec.ts
    // had its non-retrying getAttribute reads replaced for exactly this reason.
    // I reintroduced the pattern on 2026-12-24 and CI caught it.
    const check = page.locator('.aal-select__check').first();
    await expect(check).toHaveText('✓');

    // And the state it is drawn from, so a failure says which half broke.
    await expect(option).toHaveAttribute('aria-selected', 'true');
  });

  test('the native select keeps a border too', async ({ page }) => {
    const width = await style(page, '.aal-select__native', 'border-top-width');
    expect(Number.parseFloat(width ?? '0')).toBeGreaterThan(0);
  });
});

test.describe('Dialog — the surface is separable from the page behind it', () => {
  /*
   * Opened with the KEYBOARD, not a click. Chromium decides `:focus-visible`
   * from the last interaction modality, so a click before focusing leaves the
   * focus ring legitimately suppressed and the outline assertion below fails
   * on a component that is behaving correctly. That is a property of the test,
   * not of the dialog — and it is the kind of thing that gets "fixed" in the
   * component by someone who did not notice.
   */
  const open = async (page: Page) => {
    await page.getByRole('button', { name: 'Open confirmation dialog' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('alertdialog')).toBeVisible();
  };

  test('the container has a real border', async ({ page }) => {
    // The scrim is a background, and backgrounds are repainted wholesale —
    // without a border the dialog and the page become one flat surface.
    await open(page);
    const width = await style(page, '.aal-dialog', 'border-top-width');
    expect(Number.parseFloat(width ?? '0')).toBeGreaterThan(0);
  });

  test('the close button keeps a visible focus outline', async ({ page }) => {
    await open(page);
    const close = page.getByRole('button', { name: /Close dialog/i });
    await close.focus();

    const outline = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el) return null;
      const s = getComputedStyle(el);
      return { width: Number.parseFloat(s.outlineWidth), style: s.outlineStyle };
    });

    expect(outline?.style).not.toBe('none');
    expect(outline?.width ?? 0).toBeGreaterThanOrEqual(2);
  });
});

test.describe('nothing opts out of the user palette', () => {
  test('no form or overlay element sets forced-color-adjust: none', async ({ page }) => {
    // `forced-color-adjust: none` tells the OS to leave an element alone. It
    // has legitimate uses — a colour swatch — and none of them are here.
    const opted = await page.evaluate(() =>
      [...document.querySelectorAll('*')]
        .filter((el) => getComputedStyle(el).forcedColorAdjust === 'none')
        .map((el) => el.className || el.tagName),
    );
    expect(opted).toEqual([]);
  });
});
