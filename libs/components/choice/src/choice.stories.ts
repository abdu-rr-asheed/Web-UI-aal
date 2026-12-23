import type { Meta, StoryObj } from '@storybook/angular-vite';
import { AalCheckbox, AalSwitch } from './checkbox';
import { AalRadioGroup, type AalRadioOption } from './radio-group';

interface ChoiceArgs {
  hint: string;
  required: boolean;
  disabled: boolean;
  checked: boolean;
  indeterminate: boolean;
}

const DELIVERY: AalRadioOption[] = [
  { value: 'standard', label: 'Standard delivery', hint: 'Arrives in 3–5 working days' },
  { value: 'express', label: 'Express delivery', hint: 'Next working day' },
  {
    value: 'collect',
    label: 'Click and collect',
    disabled: true,
    hint: 'Unavailable at your store',
  },
];

const meta: Meta<ChoiceArgs> = {
  title: 'Components/Choice',
  component: AalCheckbox,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: [
          'Checkbox, Switch and Radio Group. All three are **real native inputs**,',
          'visually restyled — never `display: none`, never a `<div>` with a role.',
          '',
          'That one decision is the component. A retained native input keeps `Space`',
          'toggling without a keydown handler, the correct role and state for free,',
          'form participation including `name`/`value` submission, and — decisively —',
          '**Windows High Contrast rendering**, because the OS draws real checkboxes',
          'itself. A CSS-only "checkbox" made of borders and a pseudo-element simply',
          'vanishes under `forced-colors: active`, taking the checked state with it.',
          '',
          '### Accessibility',
          '',
          '| Aspect | Behaviour |',
          '| --- | --- |',
          '| Checkbox keyboard | `Space` toggles, `Tab` in and out. **Not** `Enter` — the APG does not ask for it. |',
          '| Checkbox tab stops | One **per checkbox**. A checkbox group is not a single tab stop. |',
          '| Radio keyboard | `Tab` enters at the checked radio; arrows move **and select**; `Space` selects |',
          '| Radio tab stops | **One for the whole group**, provided by the platform. AAL sets no `tabindex` anywhere. |',
          '| Group name | `<fieldset>` + `<legend>` — announces "Delivery method, radio button, Standard, 1 of 3" |',
          '| Mixed | `aria-checked="mixed"`, so a partial parent does not announce as plainly unchecked |',
          '',
          '**The radio group takes options as data, not projected children.** A radio',
          'group is one control with several values, and its single tab stop, arrow',
          'selection and group name are properties of the whole. Projecting children',
          'invites mismatched `name` attributes, which silently becomes several',
          'one-option groups that all appear selectable at once.',
          '',
          '**Cross-browser:** arrow keys wrap in Chromium and Firefox and **clamp in',
          'WebKit**. That is native behaviour, not AAL\u2019s — measured against plain',
          'HTML and recorded as D-009 in the engine-divergence register.',
          '',
          '**Known gap:** the tri-state checkbox can *display* mixed but cannot *enter*',
          'it from the keyboard; `indeterminate` is a read-only input. See',
          '`docs/patterns/choice.md`, D-C3.',
          '',
          '**WCAG 2.2 SC covered:** 1.3.1, 1.4.1, 1.4.3, 1.4.11, 2.1.1, 2.4.3, 2.4.7,',
          '2.5.3, 2.5.8, 3.2.2, 3.3.1, 3.3.2, 4.1.2.',
        ].join('\n'),
      },
    },
  },
};

export default meta;
type Story = StoryObj<ChoiceArgs>;

export const Checkbox: Story = {
  render: () => ({ template: `<aal-checkbox>Email me about order updates</aal-checkbox>` }),
};

export const CheckboxChecked: Story = {
  render: () => ({
    template: `<aal-checkbox [checked]="true">Email me about order updates</aal-checkbox>`,
  }),
};

export const CheckboxWithHint: Story = {
  render: () => ({
    template: `<aal-checkbox hint="You can unsubscribe at any time.">Marketing emails</aal-checkbox>`,
  }),
};

export const CheckboxMixed: Story = {
  render: () => ({
    template: `<aal-checkbox [indeterminate]="true">Select all add-ons</aal-checkbox>`,
  }),
  parameters: {
    docs: {
      description: {
        story:
          '`aria-checked="mixed"`. Without it a partially-selected parent announces as plainly unchecked, telling the user the opposite of the truth.',
      },
    },
  },
};

export const CheckboxDisabled: Story = {
  render: () => ({ template: `<aal-checkbox [disabled]="true">Unavailable option</aal-checkbox>` }),
};

export const Switch: Story = {
  render: () => ({
    template: `<aal-switch [checked]="true">Dark theme</aal-switch>`,
    moduleMetadata: { imports: [AalSwitch] },
  }),
  parameters: {
    docs: {
      description: {
        story:
          'A checkbox is "include this"; a switch is "this is on, and it took effect immediately". A settings toggle announced as a checkbox implies a Save button that is not coming.',
      },
    },
  },
};

export const RadioGroup: Story = {
  render: () => ({
    props: { options: DELIVERY },
    template: `<aal-radio-group legend="Delivery method" [options]="options" value="standard" />`,
    moduleMetadata: { imports: [AalRadioGroup] },
  }),
};

export const RadioGroupRequired: Story = {
  render: () => ({
    props: { options: DELIVERY },
    template: `<aal-radio-group legend="Delivery method" [options]="options" [required]="true" />`,
    moduleMetadata: { imports: [AalRadioGroup] },
  }),
};

export const RadioGroupInvalid: Story = {
  render: () => ({
    props: { options: DELIVERY },
    template: `<aal-radio-group
      legend="Delivery method"
      [options]="options"
      [required]="true"
      [touched]="true"
      error="Choose a delivery method" />`,
    moduleMetadata: { imports: [AalRadioGroup] },
  }),
  parameters: {
    docs: {
      description: {
        story:
          '`aria-invalid` sits on the **group**, not on each radio — marking every option invalid would have a screen reader announce "invalid" once per radio as the user arrows through them. Added 2026-12-23; PRD §9.3 required it and it had never been implemented.',
      },
    },
  },
};

export const RadioGroupHiddenLegend: Story = {
  render: () => ({
    props: { options: DELIVERY },
    template: `<aal-radio-group legend="Delivery method" [options]="options" [hideLegend]="true" />`,
    moduleMetadata: { imports: [AalRadioGroup] },
  }),
};
