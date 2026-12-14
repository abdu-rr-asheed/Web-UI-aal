import { Component } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations, runAxe, accessibleName } from '../../../../testing/a11y';

/**
 * Proves the accessibility test harness itself works (PRD TR-01).
 *
 * The point is the same one made for the lint gate: a harness that reports
 * nothing is indistinguishable from a harness that finds nothing, and the
 * second is worthless as evidence. Before any real component depends on
 * `expectNoA11yViolations`, it has to be shown to FAIL on something broken.
 *
 * Deleted or weakened axe wiring will break these tests rather than silently
 * turning every future component test green.
 */

@Component({
  selector: 'aal-fixture-accessible',
  standalone: true,
  template: `
    <main>
      <h1>Accessible fixture</h1>
      <button type="button" (click)="clicks = clicks + 1">Save changes</button>
      <label for="email">Email address</label>
      <input id="email" type="email" autocomplete="email" />
      <img src="chart.png" alt="Revenue rose 12% in Q3" />
    </main>
  `,
})
class AccessibleFixture {
  clicks = 0;
}

@Component({
  selector: 'aal-fixture-broken',
  standalone: true,
  template: `
    <main>
      <!--
        These defects are the POINT of this fixture — the harness has to fail on
        them, and a harness never proved to fail is not evidence of anything.
        Disabled locally so the lint gate does not reject the very input used to
        prove the axe gate works. Scoped to these two lines only.
      -->
      <!-- eslint-disable @angular-eslint/template/alt-text -->
      <img src="chart.png" />
      <!-- eslint-enable @angular-eslint/template/alt-text -->
      <input type="email" />
    </main>
  `,
})
class BrokenFixture {}

describe('a11y harness', () => {
  describe('axe integration', () => {
    it('passes a genuinely accessible fixture', async () => {
      const { container } = await render(AccessibleFixture);
      await expectNoA11yViolations(container, 'accessible fixture');
    });

    it('FAILS a fixture with a missing alt and an unlabelled input', async () => {
      const { container } = await render(BrokenFixture);
      await expect(expectNoA11yViolations(container, 'broken fixture')).rejects.toThrow(
        /blocking violation/,
      );
    });

    it('names the offending rules, so a failure is actionable', async () => {
      const { container } = await render(BrokenFixture);
      const results = await runAxe(container);
      const ids = results.violations.map((v) => v.id);
      expect(ids).toContain('image-alt');
      expect(ids).toContain('label');
    });

    it('includes the state label in the failure, since TR-01 covers every state', async () => {
      const { container } = await render(BrokenFixture);
      await expect(expectNoA11yViolations(container, 'open, with description')).rejects.toThrow(
        /open, with description/,
      );
    });

    it('runs the WCAG 2.2 AA rule set, not just the axe defaults', async () => {
      const { container } = await render(AccessibleFixture);
      const results = await runAxe(container);
      // If the tag filter were dropped, wcag22aa rules would not appear at all.
      const tags = new Set(results.passes.flatMap((p) => p.tags));
      expect(tags.has('wcag2a')).toBe(true);
      expect([...tags].some((t) => t.startsWith('wcag2'))).toBe(true);
    });
  });

  describe('jest-axe matcher registration', () => {
    it('registers toHaveNoViolations on Vitest expect', async () => {
      const { container } = await render(AccessibleFixture);
      const results = await runAxe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe('Testing Library conventions (PRD §11.4)', () => {
    it('finds controls by role and accessible name, the way a screen reader does', async () => {
      await render(AccessibleFixture);
      expect(screen.getByRole('button', { name: 'Save changes' })).toBeTruthy();
      expect(screen.getByRole('textbox', { name: 'Email address' })).toBeTruthy();
      expect(screen.getByRole('img', { name: /Revenue rose 12%/ })).toBeTruthy();
    });

    it('drives real key sequences through user-event, not synthetic events', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(AccessibleFixture);

      /**
       * Precondition, asserted rather than assumed: `tab()` walks from wherever
       * focus currently is, so "the first Tab" is only meaningful from body.
       *
       * This test and the skip-link equivalent both failed on CI (Ubuntu) with
       * focus reported on `<body>` AFTER the Tab — never on Windows. The two
       * failures share a shape, so the state is captured here to tell the
       * candidates apart on the next run rather than guess a third time.
       */
      expect(document.activeElement, 'focus did not start at the document body').toBe(document.body);

      const button = screen.getByRole('button', { name: 'Save changes' });

      // If tab() finds nothing to move to, the reason is almost always that the
      // element is not where user-event looks, or not considered visible.
      const diagnostic = () => {
        const style = getComputedStyle(button);
        return JSON.stringify({
          buttonInBody: document.body.contains(button),
          display: style.display,
          visibility: style.visibility,
          tabbableCount: document.querySelectorAll(
            'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ).length,
          activeAfterTab: document.activeElement?.tagName,
        });
      };

      await user.tab();
      expect(document.activeElement, `Tab reached nothing. State: ${diagnostic()}`).toBe(button);

      // Enter and Space must both activate a native button.
      await user.keyboard('{Enter}');
      await user.keyboard(' ');
      expect(fixture.componentInstance.clicks).toBe(2);
    });
  });

  describe('accessibleName()', () => {
    it('prefers aria-labelledby over aria-label', async () => {
      const { container } = await render(
        `<span id="t">From heading</span><button aria-labelledby="t" aria-label="From label">x</button>`,
      );
      expect(accessibleName(container.querySelector('button')!)).toBe('From heading');
    });

    it('falls back to aria-label, then to content', async () => {
      const { container } = await render(
        `<button aria-label="Close dialog">x</button><button>Content name</button>`,
      );
      const [labelled, content] = [...container.querySelectorAll('button')];
      expect(accessibleName(labelled)).toBe('Close dialog');
      expect(accessibleName(content)).toBe('Content name');
    });

    it('resolves an input name from its associated label element', async () => {
      const { container } = await render(`<label for="a">Full name</label><input id="a" />`);
      expect(accessibleName(container.querySelector('input')!)).toBe('Full name');
    });

    /**
     * These pin the fix for a defect in the harness itself.
     *
     * `fromContent` used plain `textContent`, which over-reports a name by
     * including `aria-hidden` and `[hidden]` subtrees. This is the SAME bug
     * found and fixed in `A11yAssertService.computeName` during the Sprint 1
     * adversarial review — the fix never reached the test harness, which keeps
     * its own copy, so the runtime assertion was right while the helper used
     * to verify names in tests was wrong.
     *
     * A harness that over-reports a name cannot fail a component that has
     * none, which is the one thing it exists to catch. It surfaced in Sprint 5
     * only because the data table repeats its column headings into every cell
     * for the stacked layout: `accessibleName` returned "SurnameOkonkwo" where
     * Testing Library's own role query said "Okonkwo" — the two disagreeing is
     * what made it visible.
     */
    describe('excludes hidden subtrees, as the accessibility tree does', () => {
      it('ignores an aria-hidden icon beside visible text', async () => {
        const { container } = await render(
          `<button><span aria-hidden="true">BAD</span>Save changes</button>`,
        );
        expect(accessibleName(container.querySelector('button')!)).toBe('Save changes');
      });

      it('reports NO name for a button whose only content is aria-hidden', async () => {
        // The case the icon-only assertion exists for. A non-empty answer here
        // means that assertion can never fire.
        const { container } = await render(`<button><span aria-hidden="true">x</span></button>`);
        expect(accessibleName(container.querySelector('button')!)).toBe('');
      });

      it('ignores a [hidden] subtree', async () => {
        const { container } = await render(`<button><span hidden>BAD</span>Visible</button>`);
        expect(accessibleName(container.querySelector('button')!)).toBe('Visible');
      });

      it('applies the same rule through aria-labelledby', async () => {
        // The reference resolves to an element's NAME, so hidden content
        // inside the target must be excluded there too.
        const { container } = await render(
          `<span id="n"><span aria-hidden="true">BAD</span>Real name</span><button aria-labelledby="n">x</button>`,
        );
        expect(accessibleName(container.querySelector('button')!)).toBe('Real name');
      });

      it('agrees with the role query Testing Library itself uses', async () => {
        // The disagreement between these two is what surfaced the bug, so the
        // agreement is worth asserting directly.
        const { container } = await render(
          `<button><span aria-hidden="true">Surname</span>Okonkwo</button>`,
        );
        const byRole = screen.getByRole('button', { name: 'Okonkwo' });
        expect(accessibleName(container.querySelector('button')!)).toBe('Okonkwo');
        expect(byRole).toBe(container.querySelector('button'));
      });
    });
  });
});
