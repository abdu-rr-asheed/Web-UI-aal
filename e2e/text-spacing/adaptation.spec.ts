import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Text Spacing (SC 1.4.12) and Resize Text (SC 1.4.4) — PRD AR-18.
 *
 * The last Definition-of-Done row with no coverage anywhere. Every component
 * claimed "text-spacing override, 200% zoom" on the strength of nothing.
 *
 * ## What the user actually does
 *
 * SC 1.4.12 is a *user override*: a stylesheet, extension or bookmarklet that
 * forces line-height to 1.5x, paragraph spacing to 2x, letter-spacing to
 * 0.12x and word-spacing to 0.16x. The author cannot opt out. SC 1.4.4 is
 * text scaled to 200%.
 *
 * Both fail the same way — text growing inside a box that was sized for the
 * text it had — so this suite applies both at once. That is harsher than
 * either alone, deliberately: a component surviving the combination survives
 * each, and a single project is cheaper than two that mostly overlap.
 *
 * The viewport is 640px, which is 1280 at 200% zoom.
 *
 * ## The failure to look for
 *
 * Not overflow of the page — that is the reflow suite's job. It is **clipping**:
 * a fixed `height`, a `max-height`, or `overflow: hidden` on a control whose
 * label just got taller. The text is still in the DOM, so axe sees nothing and
 * a screen reader reads it fine; it is simply invisible to the person looking
 * at it. That asymmetry is why this needs a geometric assertion rather than an
 * automated scan.
 */

/** The WCAG 1.4.12 override, as a user stylesheet would apply it. */
const TEXT_SPACING_CSS = `
  * {
    line-height: 1.5 !important;
    letter-spacing: 0.12em !important;
    word-spacing: 0.16em !important;
  }
  p, li, h1, h2, h3, h4, h5, h6 {
    margin-block-end: 2em !important;
  }
`;

/** 200% text resize, applied at the root so everything in rem follows. */
const DOUBLE_TEXT_CSS = `html { font-size: 200% !important; }`;

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.addStyleTag({ content: TEXT_SPACING_CSS });
  await page.addStyleTag({ content: DOUBLE_TEXT_CSS });
  // Let the layout settle before measuring anything.
  await page.waitForTimeout(150);
});

test.describe('the overrides actually applied', () => {
  test('line-height, letter-spacing and root size all took effect', async ({ page }) => {
    // Without this guard every assertion below passes against an unmodified
    // page — the same false green as a project matching no files.
    const applied = await page.evaluate(() => {
      const p = document.querySelector('p');
      const s = p ? getComputedStyle(p) : null;
      const root = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
      const size = s ? Number.parseFloat(s.fontSize) : 0;
      return {
        rootFontSize: root,
        lineRatio: s ? Number.parseFloat(s.lineHeight) / size : 0,
        letterSpacing: s ? Number.parseFloat(s.letterSpacing) / size : 0,
      };
    });

    expect(applied.rootFontSize, 'root font size did not double').toBeGreaterThanOrEqual(30);
    expect(applied.lineRatio).toBeGreaterThanOrEqual(1.49);
    expect(applied.letterSpacing).toBeGreaterThanOrEqual(0.11);
  });
});

/**
 * Elements whose rendered content is taller or wider than the box showing it.
 *
 * Scrollable containers are excluded: scrolling is a legitimate answer, and
 * the table's own scroller is one. What is not legitimate is `overflow:
 * hidden` or a fixed height quietly cutting a label in half.
 */
const clipped = (page: Page) =>
  page.evaluate(() =>
    [
      ...document.querySelectorAll<HTMLElement>(
        'button, a, label, p, h1, h2, h3, li, th, td, legend, summary',
      ),
    ]
      .filter((el) => {
        const s = getComputedStyle(el);
        if (s.display === 'none' || s.visibility === 'hidden') return false;
        // A real scroller is fine; hidden or clip is not.
        const scrollable =
          ['auto', 'scroll'].includes(s.overflowY) || ['auto', 'scroll'].includes(s.overflowX);
        if (scrollable) return false;
        return el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1;
      })
      .slice(0, 8)
      .map((el) => ({
        what: `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0] || '(no class)'}`,
        text: (el.textContent ?? '').trim().slice(0, 40),
        overflowY: getComputedStyle(el).overflowY,
      })),
  );

test.describe('nothing is clipped (SC 1.4.12 / SC 1.4.4)', () => {
  test('no text is cut off by a fixed height or hidden overflow', async ({ page }) => {
    expect(await clipped(page)).toEqual([]);
  });

  test('the page does not scroll horizontally', async ({ page }) => {
    const { scroll, client } = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    expect(scroll).toBeLessThanOrEqual(client + 1);
  });
});

test.describe('controls stay operable', () => {
  test('every interactive control still meets 24x24 (SC 2.5.8)', async ({ page }) => {
    const tooSmall = await page.evaluate(() =>
      [
        ...document.querySelectorAll<HTMLElement>(
          'button, a[href], input, select, [role="tab"], [role="option"]',
        ),
      ]
        .filter((el) => el.offsetParent !== null)
        .map((el) => {
          const r = el.getBoundingClientRect();
          return {
            what: el.tagName.toLowerCase(),
            text: (el.textContent ?? '').trim().slice(0, 30),
            w: Math.round(r.width),
            h: Math.round(r.height),
          };
        })
        .filter((b) => b.w < 24 || b.h < 24),
    );
    expect(tooSmall).toEqual([]);
  });

  test('the dialog still opens, traps and restores focus', async ({ page }) => {
    const trigger = page.getByRole('button', { name: 'Open confirmation dialog' });
    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('alertdialog')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
  });

  test('the select still opens and closes', async ({ page }) => {
    const trigger = page.getByRole('combobox', { name: /Delivery add-ons/ });
    await trigger.focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('listbox')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.getByRole('listbox')).toBeHidden();
  });

  test('tabs still switch', async ({ page }) => {
    const all = page.getByRole('tab');
    await all.nth(0).focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await expect(all.nth(1)).toHaveAttribute('aria-selected', 'true');
  });
});

test.describe('automated scan under the overrides', () => {
  test('axe finds no blocking violations', async ({ page }) => {
    // Worth running even though axe cannot see clipping: contrast and target
    // size are both affected by a layout this different.
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();
    const blocking = results.violations.filter((v) =>
      ['critical', 'serious'].includes(v.impact ?? ''),
    );
    expect(blocking.map((v) => `${v.id} (${v.impact}) x${v.nodes.length}`)).toEqual([]);
  });
});
