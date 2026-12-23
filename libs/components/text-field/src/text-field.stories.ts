import { Component, afterNextRender, viewChild } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { AalTextField, type AalAutocomplete, type AalTextFieldType } from './text-field';

/**
 * Storybook page for Text Field (DR-01, DR-02).
 *
 * One story per documented state. TR-01 requires axe against every state, and
 * the addon-a11y panel audits whichever story is open — a single playground
 * would leave most states unaudited while looking thoroughly documented.
 *
 * Args are a plain shape rather than derived from AalTextField: its inputs are
 * InputSignal<T>, which Storybook's Meta<T> does not unwrap.
 */
interface FieldArgs {
  label: string;
  type: AalTextFieldType;
  hint: string;
  error: string;
  placeholder: string;
  autocomplete: AalAutocomplete | '';
  value: string;
  required: boolean;
  disabled: boolean;
  readonly: boolean;
  hideLabel: boolean;
  multiline: boolean;
  rows: number;
  maxLength: number;
  showCounter: boolean;
}

const meta: Meta<FieldArgs> = {
  title: 'Components/Text Field',
  component: AalTextField,
  tags: ['autodocs'],
  argTypes: {
    label: {
      control: 'text',
      description: 'Required by the type system. A field without one is not usable (AR-11).',
    },
    hint: {
      control: 'text',
      description:
        'Announced BEFORE the error — the instruction should arrive while it can still prevent the mistake.',
    },
    error: {
      control: 'text',
      description: 'Shown and announced only once the field is `touched`.',
    },
    placeholder: {
      control: 'text',
      description: 'An example of the format. Never a label — it vanishes as the user types.',
    },
    hideLabel: {
      control: 'boolean',
      description:
        'Visually hides the label, keeping it in the accessibility tree. For a search box beside a magnifier icon, not to save space.',
    },
  },
  parameters: {
    docs: {
      description: {
        component: [
          'Renders the whole field — label, control, hint, error — rather than',
          'expecting the consumer to assemble them, because assembling them is what',
          'goes wrong. Unlabelled inputs appear on **48.6%** of the WebAIM Million',
          'sample, and almost never because the author had not heard of `<label>`:',
          '`for`/`id` pairs drift apart during refactors and nothing fails loudly.',
          '',
          '### Accessibility',
          '',
          '| Aspect | Behaviour |',
          '| --- | --- |',
          '| Element | Native `<input>` or `<textarea>`. No key is intercepted. |',
          '| Name | A real `<label for>`; `label` is required by the type system |',
          '| Description | `aria-describedby` = hint id, then error id, in that order |',
          '| Invalid | `aria-invalid` only once there is an error **and** `touched` |',
          '| Paste | Never blocked (SC 3.3.8) |',
          '',
          '**`aria-invalid` waits for `touched`.** Marking every empty required field',
          'invalid on load means a screen-reader user tabbing through a fresh form',
          'hears "invalid" on every control before typing a character. True, and useless.',
          '',
          '**The counter announces at thresholds, not per keystroke** — 80% and the',
          'limit. A live region updated on every character produces a stutter of',
          'half-spoken numbers that drowns out the user\u2019s own typing.',
          '',
          '**Known gap:** the error is referenced by `aria-describedby` but is not a',
          'live region. An error appearing reactively on a field the user already left',
          'is linked but not announced; call `focusWithError()` on submit. See',
          '`docs/patterns/text-field.md`, divergence 2.',
          '',
          '**WCAG 2.2 SC covered:** 1.3.1, 1.3.5, 1.4.1, 1.4.3, 2.4.6, 2.5.8, 3.3.1,',
          '3.3.2, 3.3.3, 3.3.7, 3.3.8, 4.1.2, 4.1.3.',
        ].join('\n'),
      },
    },
  },
};

export default meta;
type Story = StoryObj<FieldArgs>;

export const Default: Story = {
  args: { label: 'Email address', type: 'email', placeholder: 'jane@example.com' },
};

export const WithHint: Story = {
  args: { label: 'Password', type: 'password', hint: 'At least 12 characters.' },
};

export const Required: Story = {
  args: { label: 'Full name', required: true },
  parameters: {
    docs: {
      description: {
        story:
          'The asterisk is `aria-hidden` and a visually-hidden "(required)" carries the meaning — several readers do not announce punctuation at all (AR-13).',
      },
    },
  },
};

/**
 * `touched` is a public signal on the component, not an input, so the invalid
 * state cannot be set from a template binding. This host sets it directly
 * rather than calling `focusWithError()` — that would also move focus and
 * announce assertively, which on a docs page full of stories would steal focus
 * from whatever the reader was doing.
 */
@Component({
  selector: 'aal-invalid-field-demo',
  standalone: true,
  imports: [AalTextField],
  template: `
    <aal-text-field
      #field
      label="Email address"
      type="email"
      hint="We use this to send your receipt."
      error="Enter an email address in the format name@example.com"
    />
  `,
})
class InvalidFieldDemo {
  private readonly field = viewChild.required(AalTextField);

  constructor() {
    afterNextRender(() => this.field().touched.set(true));
  }
}

export const Invalid: Story = {
  render: () => ({
    template: `<aal-invalid-field-demo />`,
    moduleMetadata: { imports: [InvalidFieldDemo] },
  }),
  parameters: {
    docs: {
      description: {
        story:
          'Colour, an icon and text together — never colour alone (AR-13 / SC 1.4.1). The hint is still announced first.',
      },
    },
  },
};

export const HiddenLabel: Story = {
  args: { label: 'Search', type: 'search', hideLabel: true, placeholder: 'Search docs' },
};

export const Multiline: Story = {
  args: { label: 'Delivery notes', multiline: true, rows: 4 },
};

export const WithCounter: Story = {
  args: { label: 'Bio', multiline: true, maxLength: 200, showCounter: true },
};

export const ReadOnly: Story = {
  args: { label: 'Account number', readonly: true, value: '12345678' },
};

export const Disabled: Story = {
  args: { label: 'Account number', disabled: true, value: '12345678' },
};
