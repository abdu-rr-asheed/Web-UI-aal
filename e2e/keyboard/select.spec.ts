import { test, expect, type Page } from '@playwright/test';

/**
 * Select — APG keyboard conformance in a real browser (PRD TR-02, §9.4).
 *
 * The state machine is unit-tested in libs/primitives/listbox, which verifies
 * what the widget DECIDES. This verifies what actually happens: real focus
 * staying on the trigger, aria-activedescendant resolving to a real element,
 * and the popup never covering the focused control (SC 2.4.11).
 *
 * None of those are observable in jsdom, which has no layout engine.
 */

const trigger = (page: Page) => page.getByRole('combobox', { name: /Delivery add-ons/ });

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test.describe('collapsed — Enter, Space and arrows open the listbox', () => {
  test('ArrowDown opens', async ({ page }) => {
    const t = trigger(page);
    await t.focus();
    await expect(t).toHaveAttribute('aria-expanded', 'false');

    await page.keyboard.press('ArrowDown');

    await expect(t).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('listbox')).toBeVisible();
  });

  test('Enter opens', async ({ page }) => {
    await trigger(page).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('listbox')).toBeVisible();
  });
});

test.describe('expanded — focus stays on the trigger', () => {
  test('DOM focus never enters the popup', async ({ page }) => {
    // Moving real focus into the popup makes browsers announce the option both
    // as a focus change and as a selection change — the user hears it twice.
    const t = trigger(page);
    await t.focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');

    await expect(t).toBeFocused();
  });

  test('aria-activedescendant resolves to a real option element', async ({ page }) => {
    // A dangling activedescendant announces nothing and is indistinguishable
    // from a correct one in the markup.
    const t = trigger(page);
    await t.focus();
    await page.keyboard.press('ArrowDown');

    // Wait for the attribute to appear before reading it. `getAttribute` is a
    // single non-retrying read, so it samples whatever is in the DOM at that
    // instant — which under parallel load is sometimes the state before
    // Angular rendered the keypress. The test then reported "no active
    // descendant" for a component that had one a few milliseconds later.
    await expect(t).toHaveAttribute('aria-activedescendant', /\S/);

    const activeId = await t.getAttribute('aria-activedescendant');
    expect(activeId, 'no active descendant while open').toBeTruthy();

    const active = page.locator(`#${activeId}`);
    await expect(active).toBeAttached();
    await expect(active).toHaveAttribute('role', 'option');
  });

  test('the active option moves with the arrow keys', async ({ page }) => {
    const t = trigger(page);
    await t.focus();
    await page.keyboard.press('ArrowDown');
    await expect(t).toHaveAttribute('aria-activedescendant', /\S/);
    const first = await t.getAttribute('aria-activedescendant');

    await page.keyboard.press('ArrowDown');

    // Retries until the attribute actually changes, rather than sampling once
    // and calling an unrendered keypress a failure to move.
    await expect(t).not.toHaveAttribute('aria-activedescendant', first!);

    const second = await t.getAttribute('aria-activedescendant');
    expect(second).not.toBe(first);
  });
});

test.describe('SC 2.4.11 — the popup must not obscure the focused trigger', () => {
  test('the listbox is positioned entirely below the trigger', async ({ page }) => {
    // Focus stays on the trigger while the list is open, so a popup overlapping
    // it would hide the focused element. This is the reason the list is
    // positioned inline rather than free-floated by an overlay.
    const t = trigger(page);
    await t.focus();
    await page.keyboard.press('ArrowDown');

    const triggerBox = await t.boundingBox();
    const listBox = await page.getByRole('listbox').boundingBox();

    expect(triggerBox, 'trigger has no layout box').not.toBeNull();
    expect(listBox, 'listbox has no layout box').not.toBeNull();
    expect(
      listBox!.y,
      'the listbox overlaps its own trigger, hiding the focused element',
    ).toBeGreaterThanOrEqual(triggerBox!.y + triggerBox!.height - 1);
  });
});

/*
 * ADR-0012 — three rows that used to diverge from the APG select-only example.
 *
 * Home, End and type-ahead previously committed a value with the popup shut:
 * the only thing that changed on screen was the trigger's own text, and
 * nothing was announced. Alt+Up was unimplemented and silently behaved as a
 * plain Up. All four assertions below fail against the old behaviour.
 */
test.describe('collapsed — Home, End and typing OPEN the listbox (ADR-0012)', () => {
  test('Home opens at the first option without committing it', async ({ page }) => {
    const t = trigger(page);
    const before = await t.textContent();
    await t.focus();

    await page.keyboard.press('Home');

    await expect(page.getByRole('listbox')).toBeVisible();
    await expect(t).toHaveAttribute('aria-expanded', 'true');
    // The value is NOT committed by opening — SC 3.2.2.
    await expect(t).toHaveText(before ?? '');
  });

  test('End opens at the last option without committing it', async ({ page }) => {
    const t = trigger(page);
    const before = await t.textContent();
    await t.focus();

    await page.keyboard.press('End');

    await expect(page.getByRole('listbox')).toBeVisible();
    await expect(t).toHaveText(before ?? '');
  });

  test('typing opens the listbox and moves the active option to the match', async ({ page }) => {
    const t = trigger(page);
    const before = await t.textContent();
    await t.focus();

    await page.keyboard.press('g');

    await expect(page.getByRole('listbox')).toBeVisible();
    // aria-activedescendant must name a real option, not just any id.
    const active = await t.getAttribute('aria-activedescendant');
    expect(active).toBeTruthy();
    await expect(page.locator(`#${active}`)).toHaveRole('option');
    await expect(t).toHaveText(before ?? '');
  });
});

/*
 * NOTE on what this can and cannot prove. The docs app ships exactly one
 * <aal-select>, and it is `[multiple]="true"` — so every test in this file
 * exercises the MULTI-select path. Single-select, which §9.4 documents as the
 * primary use, has no end-to-end coverage at all. Recorded as an open row in
 * docs/patterns/select.md rather than papered over here.
 *
 * For a multi-select, closing commits nothing extra: each option was already
 * toggled as it was chosen. So what Alt+Up must do here is close and return
 * focus — which is still a real assertion, because before ADR-0012 Alt+Up was
 * not handled at all and moved the active option instead of closing.
 */
test.describe('expanded — Alt+Up closes and returns focus (ADR-0012)', () => {
  test('closes the listbox rather than moving the active option', async ({ page }) => {
    const t = trigger(page);
    await t.focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('listbox')).toBeVisible();
    await page.keyboard.press('ArrowDown');

    const activeBefore = await t.getAttribute('aria-activedescendant');

    await page.keyboard.press('Alt+ArrowUp');

    await expect(page.getByRole('listbox')).toBeHidden();
    await expect(t).toBeFocused();
    await expect(t).toHaveAttribute('aria-expanded', 'false');
    // The old behaviour: Alt+Up fell through to a plain Up and moved this.
    expect(await t.getAttribute('aria-activedescendant')).not.toBe(`${Number(activeBefore) - 1}`);
  });
});

test.describe('expanded — Escape closes without committing', () => {
  test('closes and returns focus to the trigger', async ({ page }) => {
    const t = trigger(page);
    await t.focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('listbox')).toBeVisible();

    await page.keyboard.press('Escape');

    await expect(page.getByRole('listbox')).toBeHidden();
    await expect(t).toBeFocused();
    await expect(t).toHaveAttribute('aria-expanded', 'false');
  });

  test('does not apply the option the user merely arrowed past', async ({ page }) => {
    // Escape means "undo this interaction".
    const t = trigger(page);
    const before = await t.textContent();

    await t.focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Escape');

    await expect(t).toHaveText(before!.trim());
  });
});

test.describe('multi-select', () => {
  test('declares aria-multiselectable and keeps the list open after a choice', async ({ page }) => {
    const t = trigger(page);
    await t.focus();
    await page.keyboard.press('ArrowDown');

    const list = page.getByRole('listbox');
    await expect(list).toHaveAttribute('aria-multiselectable', 'true');

    await page.keyboard.press('Enter');
    await expect(list, 'multi-select closed after one choice').toBeVisible();
  });

  test('aria-selected follows the selection', async ({ page }) => {
    const t = trigger(page);
    await t.focus();
    await page.keyboard.press('ArrowDown');

    // Scoped to the custom listbox: the native <select> on the same page also
    // exposes role="option", so an unscoped query matches its placeholder
    // first. Worth noting — an unscoped role query is a common way for a test
    // to silently assert against the wrong widget.
    const first = page.getByRole('listbox').getByRole('option').first();
    await expect(first).toHaveAttribute('aria-selected', 'false');

    await page.keyboard.press('Enter');
    await expect(first).toHaveAttribute('aria-selected', 'true');
  });
});

test.describe('native select — the recommended default', () => {
  test('is a real select with an associated label', async ({ page }) => {
    const native = page.getByRole('combobox', { name: /Country/ });
    await expect(native).toBeVisible();
    expect(await native.evaluate((el) => el.tagName)).toBe('SELECT');
  });

  test('exposes its options to the accessibility tree', async ({ page }) => {
    const native = page.getByRole('combobox', { name: /Country/ });
    await native.selectOption('fr');
    await expect(native).toHaveValue('fr');
  });

  test('marks the unavailable option disabled rather than hiding it', async ({ page }) => {
    // Removing it would hide the fact that the choice exists but is
    // unavailable, and shift every position announcement.
    const disabled = page.locator('select option[value="ru"]');
    await expect(disabled).toHaveAttribute('disabled', '');
  });
});
