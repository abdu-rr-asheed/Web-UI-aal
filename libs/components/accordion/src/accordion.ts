import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  contentChildren,
  effect,
  forwardRef,
  inject,
  input,
  numberAttribute,
  output,
  signal,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { AalDisclosureSet } from '@aal/primitives/disclosure';

/** Heading levels an accordion header may use. */
export type AalHeadingLevel = 2 | 3 | 4 | 5 | 6;

/**
 * One accordion section: a heading-wrapped trigger and its region.
 *
 * Declared as a child of `<aal-accordion>`, which coordinates which sections
 * are open and supplies the ARIA wiring. Content is projected rather than
 * passed as a string (PRD §7.11 rule 4) — accordions overwhelmingly contain
 * forms and rich content, which is the usual reason to reach for one.
 */
@Component({
  selector: 'aal-accordion-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  // Its OWN stylesheet. The markup below is rendered by this component, so a
  // rule written in the parent's accordion.css cannot match it — see the note
  // at the top of accordion-panel.css.
  styleUrl: './accordion-panel.css',
  template: `
    <!--
      The trigger is WRAPPED IN A HEADING, not merely styled like one.

      This is the whole reason an accordion is more than a stack of
      disclosures: screen-reader users navigate by heading more than by any
      other means, and an accordion whose sections are not headings is
      invisible to that. "Next heading" should step through the sections.

      The level is the author's to choose. A component that hardcodes <h3>
      produces a broken outline the moment it is placed under an <h4>, and a
      broken outline is a real SC 1.3.1 failure that looks like nothing on
      screen.
    -->
    @switch (level()) {
      @case (2) {
        <h2 class="aal-accordion__heading"><ng-container *ngTemplateOutlet="trigger" /></h2>
      }
      @case (3) {
        <h3 class="aal-accordion__heading"><ng-container *ngTemplateOutlet="trigger" /></h3>
      }
      @case (4) {
        <h4 class="aal-accordion__heading"><ng-container *ngTemplateOutlet="trigger" /></h4>
      }
      @case (5) {
        <h5 class="aal-accordion__heading"><ng-container *ngTemplateOutlet="trigger" /></h5>
      }
      @default {
        <h6 class="aal-accordion__heading"><ng-container *ngTemplateOutlet="trigger" /></h6>
      }
    }

    <ng-template #trigger>
      <button
        type="button"
        class="aal-accordion__trigger"
        [attr.id]="triggerId()"
        [attr.aria-expanded]="expanded()"
        [attr.aria-controls]="panelId()"
        [disabled]="disabled()"
        (click)="toggle()"
      >
        <!-- Decorative: aria-expanded already carries the state. -->
        <span class="aal-accordion__marker" aria-hidden="true">{{ expanded() ? '▾' : '▸' }}</span>
        <span class="aal-accordion__label">{{ heading() }}</span>
      </button>
    </ng-template>

    <!--
      The hidden ATTRIBUTE, rather than removing the panel from the DOM.

      Both keep collapsed content out of the accessibility tree, which is the
      accessibility requirement — unlike visibility:hidden or height:0, which
      leave it readable in browse mode. The difference is state: an
      accordion section very often holds a part-completed form, and destroying
      it because the user collapsed the section to look at another one is a
      real failure and a much less obvious one than a visible panel.

      This matches AalTabs for the same reason. AalDisclosure removes its panel
      instead, which is a defensible difference for a single "show more"
      detail but is worth reconciling deliberately rather than by accident.
    -->
    <div
      class="aal-accordion__panel"
      role="region"
      [attr.id]="panelId()"
      [attr.aria-labelledby]="triggerId()"
      [hidden]="!expanded()"
    >
      <ng-content />
    </div>
  `,
})
export class AalAccordionPanel {
  private readonly parent = inject<AalAccordion>(forwardRef(() => AalAccordion));

  /** Trigger label. Becomes the heading's and the button's accessible name. */
  readonly heading = input.required<string>();

  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Wiring assigned by the parent `<aal-accordion>`.
   *
   * Plain signals rather than inputs: these are projected children, so the
   * parent has no template in which to bind them, and exposing ids as inputs
   * would invite a consumer to write them by hand — which is what
   * `AriaIdService` exists to prevent (PRD §7.11).
   */
  readonly index = signal(0);
  readonly level = signal<AalHeadingLevel>(3);
  readonly expanded = signal(false);
  readonly triggerId = signal('');
  readonly panelId = signal('');

  protected toggle(): void {
    this.parent.toggle(this.index());
  }
}

/**
 * Accordion (PRD §9.9, APG Accordion).
 *
 * A set of heading-wrapped disclosures that know about each other. The state
 * — which sections are open, and whether more than one may be — comes from
 * `AalDisclosureSet` in L3, the same primitive that drives `AalNav`'s
 * submenus. That is the point of having built it as a set rather than as a
 * one-off: "several disclosures with a shared open policy" is one pattern
 * wearing two costumes.
 *
 * ## Multiple sections open by default
 *
 * `multiple` defaults to **true**. The alternative — opening one section
 * closes another — moves content the user did not ask to move, often content
 * they were midway through reading or filling in. The APG permits both, and
 * single-open accordions are common, but the surprising behaviour should be
 * the one you opt into.
 *
 * When `multiple` is false, the open section can still be collapsed. The APG
 * mentions marking it `aria-disabled` so that one section is always open; AAL
 * does not, because a control that silently refuses to do the thing it
 * advertises is worse than an accordion with everything shut.
 *
 * ## Keyboard
 *
 * Every header is its own tab stop — standard document order, not a roving
 * tabindex. Accordion sections are independent regions rather than settings of
 * one widget, and a screen-reader user expects to reach each heading the way
 * they reach any other.
 *
 * `↑`/`↓`/`Home`/`End` additionally move between headers. These are optional
 * in the APG and are implemented because PRD §9.9 lists them: without them,
 * reaching the fourth header from the first means tabbing through every
 * control inside the three expanded panels in between.
 */
@Component({
  selector: 'aal-accordion',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [AalDisclosureSet],
  styleUrl: './accordion.css',
  host: { '(keydown)': 'onKeydown($event)' },
  template: `
    <div class="aal-accordion">
      <ng-content />
    </div>
  `,
})
export class AalAccordion {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly set = inject(AalDisclosureSet);

  protected readonly panels = contentChildren(AalAccordionPanel);

  /** Heading level for every section. Required — see the panel's comment. */
  readonly headingLevel = input<AalHeadingLevel, unknown>(3, {
    transform: (v) => Math.min(Math.max(numberAttribute(v, 3), 2), 6) as AalHeadingLevel,
  });

  /** Allow more than one section open at a time. Default true. */
  readonly multiple = input(true, { transform: booleanAttribute });

  /** Emits the indices currently expanded, whenever that changes. */
  readonly expandedChange = output<readonly number[]>();

  constructor() {
    effect(() => this.set.setMultiple(this.multiple()));

    // Content-projected, so the section list is known only once content has
    // resolved and may change at any point afterwards.
    effect(() => {
      const level = this.headingLevel();
      this.panels().forEach((panel, i) => {
        panel.index.set(i);
        panel.level.set(level);
        panel.triggerId.set(this.set.triggerId(i));
        panel.panelId.set(this.set.panelId(i));
        panel.expanded.set(this.set.isOpen(i));
      });
    });
  }

  /** Open or close a section. Called by the panel's trigger. */
  toggle(index: number): void {
    this.set.toggle(index);
    this.expandedChange.emit([...this.set.openIndices()].sort((a, b) => a - b));
  }

  /** Open a section programmatically. */
  open(index: number): void {
    this.set.open(index);
    this.expandedChange.emit([...this.set.openIndices()].sort((a, b) => a - b));
  }

  /** Collapse every section. */
  closeAll(): void {
    this.set.closeAll();
    this.expandedChange.emit([]);
  }

  /**
   * `↑`/`↓`/`Home`/`End` between headers (PRD §9.9).
   *
   * Only when focus is on a header. Inside a panel these keys belong to the
   * content — intercepting `Home` while someone is editing a text field would
   * be its own defect — so the handler bails unless the event came from a
   * trigger.
   *
   * `Enter` and `Space` are not handled: every trigger is a real `<button>`,
   * so the platform fires `click` for both.
   */
  protected onKeydown(event: KeyboardEvent): void {
    const triggers = this.triggerElements();
    const current = triggers.indexOf(event.target as HTMLElement);
    if (current === -1) return;

    const next = this.targetIndex(event.key, current, triggers.length);
    if (next === null) return;

    event.preventDefault();
    triggers[next]?.focus();
  }

  /** Where a key moves focus, or null when the key is not ours. */
  private targetIndex(key: string, current: number, count: number): number | null {
    if (key === 'Home') return 0;
    if (key === 'End') return count - 1;

    // Wraps, so the last header is one keystroke from the first.
    if (key === 'ArrowDown') return (current + 1) % count;
    if (key === 'ArrowUp') return (current - 1 + count) % count;
    return null;
  }

  private triggerElements(): HTMLElement[] {
    return Array.from(
      this.host.nativeElement.querySelectorAll<HTMLElement>('.aal-accordion__trigger:not([disabled])'),
    );
  }
}
