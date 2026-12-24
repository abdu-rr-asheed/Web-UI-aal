import { test, expect, type Page } from '@playwright/test';

/**
 * Reflow at 320 CSS px for the components `reflow.spec.ts` does not reach
 * (PRD AR-17 / SC 1.4.10): Text Field, Choice, Select and Dialog.
 *
 * The existing suite covers navigation, tabs, pagination and the data table —
 * the components whose reflow is visually obvious. These four are the ones
 * where it is not, and where the failure is quieter: a form that scrolls
 * sideways is still usable with a mouse and effectively unusable with a
 * screen magnifier, which is the population SC 1.4.10 exists for.
 *
 * File named `forms-reflow.spec.ts` so the project's
 * `testMatch: /a11y\/.*reflow.*\.spec\.ts/` picks it up. That pattern is why
 * the original project ran zero tests for four sprints: it was configured
 * before any matching file existed, and a project matching nothing reports
 * success.
 */

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

/** Fails loudly if this is not actually running narrow. */
test('the viewport is actually 320px, so the rest of this file means something', async ({
  page,
}) => {
  const width = await page.evaluate(() => document.documentElement.clientWidth);
  expect(width, 'this suite must run in the reflow-320 project').toBeLessThanOrEqual(320);
});

/** Does this element push past the viewport's right edge? */
const overflows = (page: Page, selector: string) =>
  page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return { found: false, overflow: 0 };
    const rect = el.getBoundingClientRect();
    return {
      found: true,
      overflow: Math.round(rect.right - document.documentElement.clientWidth),
    };
  }, selector);

test.describe('Text Field fits and stacks', () => {
  test('the control does not overflow the viewport', async ({ page }) => {
    const { found, overflow } = await overflows(page, '.aal-field__control');
    expect(found, 'no text field rendered on the page').toBe(true);
    expect(overflow, 'the text field extends past the right edge').toBeLessThanOrEqual(0);
  });

  test('label, control and hint stack vertically rather than sitting in a row', async ({
    page,
  }) => {
    const boxes = await page.evaluate(() => {
      const field = document.querySelector('.aal-field');
      const label = field?.querySelector('.aal-field__label');
      const control = field?.querySelector('.aal-field__control');
      if (!label || !control) return null;
      return {
        label: label.getBoundingClientRect().bottom,
        control: control.getBoundingClientRect().top,
      };
    });

    expect(boxes).not.toBeNull();
    // The control begins at or below the label's baseline — a side-by-side
    // layout would put them on the same line and force horizontal scrolling.
    expect(boxes!.control).toBeGreaterThanOrEqual(boxes!.label - 1);
  });

  test('the character counter does not force the field wider', async ({ page }) => {
    const { found, overflow } = await overflows(page, '.aal-field__counter');
    if (!found) test.skip(true, 'no counter on this page');
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe('Choice controls fit and keep their target size', () => {
  test('a long checkbox label wraps rather than overflowing', async ({ page }) => {
    const { found, overflow } = await overflows(page, '.aal-choice');
    expect(found).toBe(true);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('the radio group fits inside the viewport', async ({ page }) => {
    const { found, overflow } = await overflows(page, '.aal-radio-group');
    expect(found).toBe(true);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('every checkbox and radio still meets 24x24 at this width (SC 2.5.8)', async ({ page }) => {
    // The failure mode this catches is real: the table's stacked layout at
    // 320px originally clipped its sort buttons to 1px tall (D-010 follow-up).
    const tooSmall = await page.evaluate(() =>
      [...document.querySelectorAll('.aal-choice__input')]
        .map((el) => {
          const r = el.getBoundingClientRect();
          return { id: el.id, w: Math.round(r.width), h: Math.round(r.height) };
        })
        .filter((b) => b.w < 24 || b.h < 24),
    );
    expect(tooSmall).toEqual([]);
  });
});

test.describe('Select fits, open and closed', () => {
  test('the trigger does not overflow', async ({ page }) => {
    const { found, overflow } = await overflows(page, '.aal-select__trigger');
    expect(found).toBe(true);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('the native select does not overflow', async ({ page }) => {
    const { found, overflow } = await overflows(page, '.aal-select__native');
    expect(found).toBe(true);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('the OPEN listbox stays inside the viewport', async ({ page }) => {
    // An inline popup inherits the trigger's width, so this is the assertion
    // that would catch a future switch to absolute positioning with a fixed
    // min-width.
    await page.getByRole('combobox', { name: /Delivery add-ons/ }).click();
    await expect(page.getByRole('listbox')).toBeVisible();

    const { overflow } = await overflows(page, '.aal-select__listbox');
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('opening the listbox does not introduce horizontal scrolling', async ({ page }) => {
    await page.getByRole('combobox', { name: /Delivery add-ons/ }).click();
    await expect(page.getByRole('listbox')).toBeVisible();

    const scrolls = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(scrolls, 'the open listbox pushed the document sideways').toBe(false);
  });
});

test.describe('Dialog fits at 320px', () => {
  const open = async (page: Page) => {
    await page.getByRole('button', { name: 'Open confirmation dialog' }).click();
    await expect(page.getByRole('alertdialog')).toBeVisible();
  };

  test('the dialog does not overflow the viewport', async ({ page }) => {
    await open(page);
    const { overflow } = await overflows(page, '.aal-dialog');
    expect(overflow, 'the dialog is wider than a 320px viewport').toBeLessThanOrEqual(0);
  });

  test('the action buttons wrap instead of overflowing', async ({ page }) => {
    await open(page);
    const { overflow } = await overflows(page, '.aal-dialog__actions');
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('an open dialog does not make the document scroll sideways', async ({ page }) => {
    await open(page);
    const scrolls = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(scrolls).toBe(false);
  });

  test('every action button still meets 24x24 (SC 2.5.8)', async ({ page }) => {
    await open(page);
    const tooSmall = await page.evaluate(() =>
      [...document.querySelectorAll('.aal-dialog__actions button, .aal-dialog__close')]
        .map((el) => {
          const r = el.getBoundingClientRect();
          return {
            text: el.textContent?.trim().slice(0, 20),
            w: Math.round(r.width),
            h: Math.round(r.height),
          };
        })
        .filter((b) => b.w < 24 || b.h < 24),
    );
    expect(tooSmall).toEqual([]);
  });
});
