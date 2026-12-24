import { test, expect } from '@playwright/test';

/**
 * Data table — static mode (PRD TR-02, TR-04, §9.8).
 *
 * The unit suite asserts the markup produces the right roles in jsdom. This
 * asserts the **computed accessibility tree** in real engines, which is the
 * only place a table's semantics are actually decided: `role="table"` in the
 * DOM is a request, and the browser grants or ignores it based on layout. The
 * `<fieldset>`-as-`group` surprise in Sprint 2 was the same lesson.
 *
 * Static mode binds no keys. The sort buttons and selection checkboxes are
 * ordinary controls in the normal tab order, and everything else belongs to
 * the browser's and screen reader's own table navigation.
 */

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test.describe('native semantics survive into the accessibility tree (SC 1.3.1)', () => {
  test('the computed tree reports a table named by its caption', async ({ page }) => {
    await expect(page.getByRole('table', { name: /Teams/ })).toBeVisible();
  });

  test('the tree reports column headers, row headers and cells', async ({ page }) => {
    // These four roles ARE the navigation model assistive technology
    // implements. A CSS-grid layout of divs renders identically and offers
    // none of them (ADR-0006).
    const table = page.getByRole('table', { name: /Teams/ });

    await expect(table.getByRole('columnheader')).toHaveCount(4); // 3 columns + select-all
    await expect(table.getByRole('rowheader')).toHaveCount(4);
    expect(await table.getByRole('row').count()).toBeGreaterThan(4);
  });

  test('the row-identifying cell is a ROW HEADER, not a plain cell', async ({ page }) => {
    await expect(
      page.getByRole('table', { name: /Teams/ }).getByRole('rowheader', { name: 'Platform' }),
    ).toBeVisible();
  });
});

test.describe('Sorting is a button inside the header', () => {
  const sortButton = (page: import('@playwright/test').Page, name: string) =>
    page.getByRole('table', { name: /Teams/ }).getByRole('button', { name: new RegExp(name) });

  test('is reachable and operable by keyboard', async ({ page }) => {
    const button = sortButton(page, 'Team');
    await button.focus();
    await expect(button).toBeFocused();

    await page.keyboard.press('Enter');

    await expect(page.getByRole('columnheader', { name: /Team/ })).toHaveAttribute(
      'aria-sort',
      'ascending',
    );
  });

  test('Space activates it too, because it is a real button', async ({ page }) => {
    await sortButton(page, 'People').focus();
    await page.keyboard.press(' ');

    await expect(page.getByRole('columnheader', { name: /People/ })).toHaveAttribute(
      'aria-sort',
      'ascending',
    );
  });

  test('reorders the rows, and keeps focus on the control that did it', async ({ page }) => {
    // Sorting replaces the table's contents. Losing focus would drop a
    // keyboard user out of the table at the moment their action lands.
    const button = sortButton(page, 'Team');
    await button.focus();
    await page.keyboard.press('Enter');

    const first = page.getByRole('table', { name: /Teams/ }).getByRole('rowheader').first();
    await expect(first).toHaveText(/Accessibility/);
    await expect(button).toBeFocused();
  });

  test('flips direction on a second press', async ({ page }) => {
    const button = sortButton(page, 'Team');
    await button.focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');

    await expect(page.getByRole('columnheader', { name: /Team/ })).toHaveAttribute(
      'aria-sort',
      'descending',
    );
    await expect(
      page.getByRole('table', { name: /Teams/ }).getByRole('rowheader').first(),
    ).toHaveText(/Research/);
  });

  test('marks exactly one column sorted', async ({ page }) => {
    await sortButton(page, 'Team').focus();
    await page.keyboard.press('Enter');
    await sortButton(page, 'People').focus();
    await page.keyboard.press('Enter');

    await expect(page.getByRole('columnheader', { name: /Team/ })).toHaveAttribute(
      'aria-sort',
      'none',
    );
    await expect(page.getByRole('columnheader', { name: /People/ })).toHaveAttribute(
      'aria-sort',
      'ascending',
    );
  });
});

test.describe('Row selection names the row, not its position', () => {
  test('each checkbox is named after its row-identifying cell', async ({ page }) => {
    // "Select row: 4" is meaningless out of context and changes the moment the
    // table is sorted — the control's name would change without the row it
    // acts on changing at all.
    await expect(page.getByRole('checkbox', { name: 'Select row: Platform' })).toBeAttached();
  });

  test('the name follows the row through a sort', async ({ page }) => {
    await page.getByRole('table', { name: /Teams/ }).getByRole('button', { name: /Team/ }).click();

    await expect(page.getByRole('checkbox', { name: 'Select row: Platform' })).toBeAttached();
  });

  test('select-all is named, and reports a partial selection as mixed', async ({ page }) => {
    const all = page.getByRole('checkbox', { name: 'Select all rows' });
    await expect(all).toBeAttached();

    await page.getByRole('checkbox', { name: 'Select row: Platform' }).check();

    // Asserts the computed STATE, not an attribute. AAL stopped writing
    // aria-checked on 2026-12-23 (D-C4) — on a native checkbox the platform
    // owns that state and the attribute is ignored outright.
    await expect(
      page.getByRole('checkbox', { name: 'Select all rows', checked: 'mixed' }),
    ).toHaveCount(1);
  });
});

test.describe('static mode intercepts no keys (PRD §9.8)', () => {
  test('arrow keys do not move focus between cells', async ({ page }) => {
    // Grid-style arrow navigation is only correct when cells are themselves
    // interactive. Binding it to a table of text takes away the native table
    // navigation the user already knows and gives nothing back.
    const button = page.getByRole('table', { name: /Teams/ }).getByRole('button', { name: /Team/ });
    await button.focus();

    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowRight');

    await expect(button).toBeFocused();
  });

  test('the table is not a single tab stop', async ({ page }) => {
    // The opposite of Tabs, deliberately: every control inside a static table
    // is an ordinary control in the document's tab order.
    const sort = page.getByRole('table', { name: /Teams/ }).getByRole('button', { name: /Team/ });
    await sort.focus();

    await page.keyboard.press('Tab');

    await expect(sort).not.toBeFocused();
  });
});
