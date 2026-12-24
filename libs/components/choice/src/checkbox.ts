import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  model,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { AriaIdService } from '@aal/a11y-core';

/**
 * Checkbox (PRD §9.3, APG Checkbox pattern).
 *
 * A **real** `<input type="checkbox">`, visually restyled rather than replaced.
 * The native input is kept in the DOM and merely made transparent — never
 * `display: none`, never `visibility: hidden`, never `appearance: none` on a
 * `<div>` pretending to be a control.
 *
 * That distinction is the whole component. A hidden native input keeps:
 *
 * - `Space` toggling, without a keydown handler that has to re-implement it
 * - the correct role, state and change events for free
 * - form participation, including `name`/`value` submission
 * - **Windows High Contrast rendering** — the OS draws real checkboxes itself,
 *   so a CSS-only "checkbox" made of borders and a pseudo-element simply
 *   vanishes in forced-colors mode, taking the checked state with it
 *
 * The indeterminate state is carried by the native `indeterminate` IDL
 * property alone. HTML-AAM maps it to `checked="mixed"` in the accessibility
 * tree, which is the only way to express "some but not all" — a tri-state
 * parent checkbox otherwise announces as plainly unchecked, telling the user
 * the opposite of the truth.
 *
 * **AAL writes no `aria-checked` here, deliberately** (D-C4, fixed
 * 2026-12-23). It used to write `aria-checked="mixed"` alongside the property,
 * which looked like belt and braces and was in fact two origins for one ARIA
 * state — the single-origin property this library's research claim rests on.
 *
 * Measuring it settled the question more bluntly than expected. In Chromium's
 * real accessibility tree, read over CDP:
 *
 *   native `indeterminate`, no `aria-checked`      -> checked=mixed
 *   native `indeterminate` + `aria-checked=mixed`  -> checked=mixed
 *   `aria-checked=mixed` with no `indeterminate`   -> checked=FALSE
 *
 * The last line is the finding. On a native checkbox `aria-checked` is
 * ignored outright — ARIA in HTML prohibits it there precisely because the
 * native state already maps — so the attribute was never a competing origin.
 * It was inert, and its presence merely implied AAL was the author of a state
 * the platform owns. WebKit agrees.
 */
@Component({
  selector: 'aal-checkbox',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './choice.css',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AalCheckbox), multi: true },
  ],
  template: `
    <div class="aal-choice" [class.aal-choice--disabled]="disabled()">
      <input
        #control
        type="checkbox"
        class="aal-choice__input"
        [attr.id]="controlId"
        [attr.name]="name() || null"
        [attr.value]="value() || null"
        [attr.aria-describedby]="hint() ? hintId : null"
        [checked]="checked()"
        [indeterminate]="indeterminate()"
        [disabled]="disabled()"
        [required]="required()"
        (change)="toggle($event)"
        (blur)="onTouched()"
      />
      <!--
        Decorative. The native input above is the control; this only draws it.
        aria-hidden so the tree describes one checkbox, not two.
      -->
      <span class="aal-choice__indicator" aria-hidden="true">
        @if (indeterminate()) {
          <span class="aal-choice__dash"></span>
        } @else if (checked()) {
          <span class="aal-choice__tick"></span>
        }
      </span>
      <label class="aal-choice__label" [attr.for]="controlId">
        <ng-content />
        @if (required()) {
          <span class="aal-visually-hidden">(required)</span>
        }
      </label>
    </div>
    @if (hint()) {
      <p class="aal-choice__hint" [attr.id]="hintId">{{ hint() }}</p>
    }
  `,
})
export class AalCheckbox implements ControlValueAccessor {
  private readonly ids = inject(AriaIdService);
  private readonly controlEl = viewChild<ElementRef<HTMLInputElement>>('control');

  readonly controlId = this.ids.next('aal-checkbox');
  readonly hintId = this.ids.next('aal-checkbox-hint');

  readonly name = input<string>('');
  readonly value = input<string>('');
  readonly hint = input<string>('');
  readonly required = input(false, { transform: booleanAttribute });

  readonly checked = model(false);
  readonly disabled = model(false);

  /**
   * Tri-state: "some but not all" for a parent controlling a group.
   *
   * Sets the native `indeterminate` property, which the platform maps to
   * `checked="mixed"`. Without it a partially-selected parent announces as
   * unchecked, which tells the user the opposite of the truth.
   *
   * Read-only: the APG's mixed-state `Space` cycle is not implemented, so the
   * component can display mixed but never enter it from the keyboard. See
   * docs/patterns/choice.md, D-C3.
   */
  readonly indeterminate = input(false, { transform: booleanAttribute });

  private onChange: (v: boolean) => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  writeValue(v: boolean | null): void {
    this.checked.set(!!v);
  }
  registerOnChange(fn: (v: boolean) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }

  protected toggle(event: Event): void {
    const next = (event.target as HTMLInputElement).checked;
    this.checked.set(next);
    this.onChange(next);
  }

  /** The native input, for a parent form managing focus. */
  get controlElement(): HTMLInputElement | null {
    return this.controlEl()?.nativeElement ?? null;
  }
}

/**
 * Switch (APG Switch pattern).
 *
 * A checkbox with `role="switch"`. The difference is semantic, not cosmetic:
 * a checkbox is "include this", a switch is "this is on or off, and it takes
 * effect immediately". Screen readers announce them differently, and a
 * settings toggle announced as a checkbox implies a Save button that is not
 * coming.
 *
 * Still a native `<input type="checkbox">` underneath, for the same reasons as
 * the checkbox above.
 */
@Component({
  selector: 'aal-switch',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './choice.css',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AalSwitch), multi: true },
  ],
  template: `
    <div class="aal-choice aal-choice--switch" [class.aal-choice--disabled]="disabled()">
      <input
        #control
        type="checkbox"
        role="switch"
        class="aal-choice__input"
        [attr.id]="controlId"
        [attr.name]="name() || null"
        [attr.aria-describedby]="hint() ? hintId : null"
        [attr.aria-checked]="ariaChecked()"
        [checked]="checked()"
        [disabled]="disabled()"
        (change)="toggle($event)"
        (blur)="onTouched()"
      />
      <span class="aal-switch__track" aria-hidden="true">
        <span class="aal-switch__thumb"></span>
      </span>
      <label class="aal-choice__label" [attr.for]="controlId"><ng-content /></label>
    </div>
    @if (hint()) {
      <p class="aal-choice__hint" [attr.id]="hintId">{{ hint() }}</p>
    }
  `,
})
export class AalSwitch implements ControlValueAccessor {
  private readonly ids = inject(AriaIdService);
  private readonly controlEl = viewChild<ElementRef<HTMLInputElement>>('control');

  readonly controlId = this.ids.next('aal-switch');
  readonly hintId = this.ids.next('aal-switch-hint');

  readonly name = input<string>('');
  readonly hint = input<string>('');
  readonly checked = model(false);
  readonly disabled = model(false);

  /**
   * `aria-checked` IS written here, unlike on the checkbox above.
   *
   * Measured 2026-12-23: in both Chromium's real tree and WebKit's, a native
   * checkbox carrying `role="switch"` reports `checked` from the native
   * property alone, with or without this attribute. So in the BROWSER tree it
   * is redundant.
   *
   * It is kept because that measurement does not answer the question that
   * matters. Overriding a native element's role is exactly the case where a
   * screen reader may stop following the HTML-AAM mapping, and a browser
   * accessibility tree is not an assistive technology. A switch reporting no
   * state is worse than no switch, and the cost of being wrong is asymmetric.
   *
   * This is therefore an explicit, bounded exception to the single-origin
   * rule, and the NVDA and VoiceOver passes are what will settle it — the one
   * question the automated suite cannot answer. Recorded as D-C6.
   */
  protected readonly ariaChecked = computed(() => (this.checked() ? 'true' : 'false'));

  private onChange: (v: boolean) => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  writeValue(v: boolean | null): void {
    this.checked.set(!!v);
  }
  registerOnChange(fn: (v: boolean) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }

  protected toggle(event: Event): void {
    const next = (event.target as HTMLInputElement).checked;
    this.checked.set(next);
    this.onChange(next);
  }

  get controlElement(): HTMLInputElement | null {
    return this.controlEl()?.nativeElement ?? null;
  }
}
