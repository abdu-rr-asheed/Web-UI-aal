import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { provideAal } from '@aal/a11y-core';
import { AalAccordion, AalAccordionPanel } from './accordion';
import type { AalHeadingLevel } from './accordion';
import { accessibleName, expectNoA11yViolations } from '../../../../testing/a11y';

/**
 * Accordion (PRD §9.9, APG Accordion).
 *
 * Each describe block is named after a row of the APG interaction table, so
 * the report reads as a conformance document (PRD §11.4).
 */
@Component({
  selector: 'aal-accordion-host',
  standalone: true,
  imports: [AalAccordion, AalAccordionPanel],
  template: `
    <h2>Checkout</h2>
    <aal-accordion
      [headingLevel]="level()"
      [multiple]="multiple()"
      (expandedChange)="expanded.set($event)"
    >
      <aal-accordion-panel heading="Delivery">
        <p>Delivery options.</p>
      </aal-accordion-panel>
      <aal-accordion-panel heading="Payment">
        <label for="card">Card number</label>
        <input id="card" />
      </aal-accordion-panel>
      <aal-accordion-panel heading="Gift options" [disabled]="giftDisabled()">
        <p>Gift wrapping.</p>
      </aal-accordion-panel>
    </aal-accordion>
  `,
})
class AccordionHost {
  readonly level = signal<AalHeadingLevel>(3);
  readonly multiple = signal(true);
  readonly giftDisabled = signal(false);
  readonly expanded = signal<readonly number[]>([]);
}

const setup = async () => {
  const result = await render(AccordionHost, { providers: [provideAal({ assertions: 'off' })] });
  const settle = async () => {
    result.fixture.detectChanges();
    await result.fixture.whenStable();
    result.fixture.detectChanges();
  };
  await settle();
  return { ...result, settle, user: userEvent.setup() };
};

const trigger = (name: string) => screen.getByRole('button', { name: new RegExp(name) });

describe('AalAccordion', () => {
  describe('each section is a HEADING (SC 1.3.1, 2.4.6)', () => {
    it('wraps every trigger in a heading', async () => {
      // The reason an accordion is more than a stack of disclosures: screen-
      // reader users navigate by heading more than by any other means, and
      // sections that are not headings are invisible to that.
      await setup();
      expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(3);
    });

    it('names the heading after the section', async () => {
      await setup();
      expect(screen.getByRole('heading', { name: /Delivery/, level: 3 })).toBeTruthy();
    });

    it('lets the AUTHOR choose the level', async () => {
      // A component that hardcodes h3 produces a broken outline the moment it
      // is placed under an h4 — a real SC 1.3.1 failure that looks like
      // nothing on screen.
      const { fixture, settle } = await setup();
      fixture.componentInstance.level.set(4);
      await settle();

      expect(screen.getAllByRole('heading', { level: 4 })).toHaveLength(3);
      expect(screen.queryAllByRole('heading', { level: 3 })).toHaveLength(0);
    });

    it('clamps an out-of-range level rather than emitting an invalid heading', async () => {
      const { fixture, settle } = await setup();
      fixture.componentInstance.level.set(9 as AalHeadingLevel);
      await settle();

      expect(screen.getAllByRole('heading', { level: 6 })).toHaveLength(3);
    });

    it('keeps the trigger a BUTTON inside the heading', async () => {
      // Not a heading with a click handler: that would give one element both
      // roles and take it out of the heading navigation it exists for.
      await setup();
      expect(trigger('Delivery').tagName).toBe('BUTTON');
      expect(trigger('Delivery').closest('h3')).not.toBeNull();
    });

    it('excludes the decorative marker from the accessible name', async () => {
      await setup();
      expect(accessibleName(trigger('Delivery'))).toBe('Delivery');
    });
  });

  describe('Enter or Space — toggles the section', () => {
    it('starts with every section collapsed', async () => {
      await setup();
      expect(trigger('Delivery').getAttribute('aria-expanded')).toBe('false');
      expect(screen.queryAllByRole('region')).toHaveLength(0);
    });

    it('expands on click and exposes the region', async () => {
      const { user, settle } = await setup();
      await user.click(trigger('Delivery'));
      await settle();

      expect(trigger('Delivery').getAttribute('aria-expanded')).toBe('true');
      expect(screen.getByRole('region', { name: /Delivery/ })).toBeTruthy();
    });

    it('toggles closed again', async () => {
      const { user, settle } = await setup();
      await user.click(trigger('Delivery'));
      await settle();
      await user.click(trigger('Delivery'));
      await settle();

      expect(trigger('Delivery').getAttribute('aria-expanded')).toBe('false');
    });

    it('activates on Enter and Space, via the native button', async () => {
      const { user, settle } = await setup();
      trigger('Delivery').focus();

      await user.keyboard('{Enter}');
      await settle();
      expect(trigger('Delivery').getAttribute('aria-expanded')).toBe('true');

      await user.keyboard(' ');
      await settle();
      expect(trigger('Delivery').getAttribute('aria-expanded')).toBe('false');
    });

    it('does not toggle a disabled section', async () => {
      const { fixture, user, settle } = await setup();
      fixture.componentInstance.giftDisabled.set(true);
      await settle();

      await user.click(trigger('Gift options'));
      await settle();

      expect(trigger('Gift options').getAttribute('aria-expanded')).toBe('false');
    });

    it('points aria-controls at the panel that exists', async () => {
      const { user, settle, container } = await setup();
      await user.click(trigger('Delivery'));
      await settle();

      const panelId = trigger('Delivery').getAttribute('aria-controls')!;
      expect(container.querySelector(`#${panelId}`)?.getAttribute('role')).toBe('region');
    });
  });

  describe('collapsed content is out of the accessibility tree', () => {
    it('exposes no region while collapsed', async () => {
      // visibility:hidden and height:0 both leave content readable in browse
      // mode, so the user reads a panel the trigger calls collapsed.
      await setup();
      expect(screen.queryAllByRole('region')).toHaveLength(0);
    });

    it('hides the collapsed panel with the hidden ATTRIBUTE', async () => {
      const { container } = await setup();
      expect(container.querySelector('.aal-accordion__panel')?.hasAttribute('hidden')).toBe(true);
    });

    it('KEEPS the panel in the DOM, so content inside survives a collapse', async () => {
      // An accordion section very often holds a part-completed form.
      // Destroying it because the user collapsed the section to look at
      // another one is a real failure and a much less obvious one.
      const { user, settle, container } = await setup();

      await user.click(trigger('Payment'));
      await settle();
      await user.type(screen.getByRole('textbox', { name: /Card number/ }), '4242');
      await settle();

      await user.click(trigger('Payment'));
      await settle();
      await user.click(trigger('Payment'));
      await settle();

      expect((container.querySelector('#card') as HTMLInputElement).value).toBe('4242');
    });
  });

  describe('multiple sections (default) versus single', () => {
    it('allows several sections open at once by default', async () => {
      // Opening one section closing another moves content the user did not
      // ask to move — the surprising behaviour should be the opt-in.
      const { user, settle } = await setup();
      await user.click(trigger('Delivery'));
      await settle();
      await user.click(trigger('Payment'));
      await settle();

      expect(screen.getAllByRole('region')).toHaveLength(2);
    });

    it('closes the previous section when multiple is off', async () => {
      const { fixture, user, settle } = await setup();
      fixture.componentInstance.multiple.set(false);
      await settle();

      await user.click(trigger('Delivery'));
      await settle();
      await user.click(trigger('Payment'));
      await settle();

      expect(screen.getAllByRole('region')).toHaveLength(1);
      expect(trigger('Delivery').getAttribute('aria-expanded')).toBe('false');
    });

    it('still lets the open section be collapsed in single mode', async () => {
      // The APG suggests aria-disabling the open header so one is always open.
      // A control that silently refuses to do what it advertises is worse
      // than an accordion with everything shut.
      const { fixture, user, settle } = await setup();
      fixture.componentInstance.multiple.set(false);
      await settle();

      await user.click(trigger('Delivery'));
      await settle();
      await user.click(trigger('Delivery'));
      await settle();

      expect(trigger('Delivery').getAttribute('aria-expanded')).toBe('false');
      expect(trigger('Delivery').hasAttribute('aria-disabled')).toBe(false);
    });

    it('reports which sections are expanded', async () => {
      const { fixture, user, settle } = await setup();
      await user.click(trigger('Payment'));
      await settle();
      await user.click(trigger('Delivery'));
      await settle();

      expect(fixture.componentInstance.expanded()).toEqual([0, 1]);
    });
  });

  describe('Down Arrow — moves focus to the next header', () => {
    it('moves down and wraps', async () => {
      const { user, settle } = await setup();
      trigger('Delivery').focus();

      await user.keyboard('{ArrowDown}');
      await settle();
      expect(document.activeElement).toBe(trigger('Payment'));

      await user.keyboard('{ArrowDown}{ArrowDown}');
      await settle();
      expect(document.activeElement).toBe(trigger('Delivery'));
    });
  });

  describe('Up Arrow — moves focus to the previous header', () => {
    it('moves up and wraps', async () => {
      const { user, settle } = await setup();
      trigger('Payment').focus();

      await user.keyboard('{ArrowUp}');
      await settle();
      expect(document.activeElement).toBe(trigger('Delivery'));

      await user.keyboard('{ArrowUp}');
      await settle();
      expect(document.activeElement).toBe(trigger('Gift options'));
    });
  });

  describe('Home and End — first and last header', () => {
    it('Home moves to the first', async () => {
      const { user, settle } = await setup();
      trigger('Gift options').focus();

      await user.keyboard('{Home}');
      await settle();

      expect(document.activeElement).toBe(trigger('Delivery'));
    });

    it('End moves to the last', async () => {
      const { user, settle } = await setup();
      trigger('Delivery').focus();

      await user.keyboard('{End}');
      await settle();

      expect(document.activeElement).toBe(trigger('Gift options'));
    });
  });

  describe('the arrow keys belong to the panel content, not the accordion', () => {
    it('does NOT intercept keys pressed inside a panel', async () => {
      // Swallowing Home while someone is editing a text field would be its own
      // defect. The handler only claims keys that came from a header.
      const { user, settle } = await setup();
      await user.click(trigger('Payment'));
      await settle();

      const field = screen.getByRole('textbox', { name: /Card number/ });
      field.focus();
      await user.keyboard('{Home}{ArrowUp}');
      await settle();

      expect(document.activeElement).toBe(field);
    });
  });

  describe('every header is its own tab stop (SC 2.4.3)', () => {
    it('gives no header a negative tabindex', async () => {
      // The opposite of Tabs, deliberately: accordion sections are
      // independent regions, not settings of one widget, so a screen-reader
      // user reaches each heading the way they reach any other.
      await setup();
      const stops = screen
        .getAllByRole('button')
        .filter((b) => b.getAttribute('tabindex') === '-1');
      expect(stops).toHaveLength(0);
    });
  });

  describe('axe — every documented state (TR-01)', () => {
    it('is clean collapsed', async () => {
      const { container } = await setup();
      await expectNoA11yViolations(container, 'collapsed');
    });

    it('is clean with one section open', async () => {
      const { container, user, settle } = await setup();
      await user.click(trigger('Delivery'));
      await settle();
      await expectNoA11yViolations(container, 'one open');
    });

    it('is clean with several sections open', async () => {
      const { container, user, settle } = await setup();
      await user.click(trigger('Delivery'));
      await settle();
      await user.click(trigger('Payment'));
      await settle();
      await expectNoA11yViolations(container, 'several open');
    });

    it('is clean with a disabled section', async () => {
      const { container, fixture, settle } = await setup();
      fixture.componentInstance.giftDisabled.set(true);
      await settle();
      await expectNoA11yViolations(container, 'disabled section');
    });

    it('is clean at heading level 2', async () => {
      const { container, fixture, settle } = await setup();
      fixture.componentInstance.level.set(2);
      await settle();
      await expectNoA11yViolations(container, 'level 2');
    });
  });
});
