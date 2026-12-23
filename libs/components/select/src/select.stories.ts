import type { Meta, StoryObj } from '@storybook/angular-vite';
import { AalNativeSelect } from './native-select';
import { AalSelect, type AalSelectOption } from './select';

const COUNTRIES: AalSelectOption[] = [
  { value: 'uk', label: 'United Kingdom' },
  { value: 'ie', label: 'Ireland' },
  { value: 'fr', label: 'France' },
  { value: 'de', label: 'Germany', disabled: true },
  { value: 'es', label: 'Spain' },
];

const meta: Meta<AalSelect> = {
  title: 'Components/Select',
  component: AalSelect,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: [
          '## Prefer `<aal-native-select>`',
          '',
          'A native `<select>` gets the mobile picker, the platform keyboard model and',
          'screen-reader behaviour tuned over decades — none of which a custom widget',
          'fully reproduces. `<aal-select>` exists for multi-select and rich option',
          'content. If neither applies, use the native one; it is the documented',
          'default recommendation.',
          '',
          '### Accessibility',
          '',
          '| Aspect | Behaviour |',
          '| --- | --- |',
          '| Trigger | `<button role="combobox">` with `aria-expanded`, `aria-controls` |',
          '| Focus | **Stays on the trigger.** The active option moves via `aria-activedescendant` |',
          '| Collapsed | `Enter` / `Space` / `↓` / `↑` open; `Home` / `End` / typing open at an option |',
          '| Open | `↑`/`↓` move (no wrap), `Home`/`End`, `PageUp`/`PageDown` by 10, typing, `Enter`/`Space` commit, `Escape` cancels, `Tab` commits and leaves, `Alt+↑` commits and closes |',
          '| Position | Rendered inline **below** the trigger, so it can never cover the focused control (SC 2.4.11) |',
          '',
          '**DOM focus never enters the popup.** Moving real focus into the list makes',
          'browsers announce the option twice — once as a focus change and once as a',
          'selection change.',
          '',
          '**Three keyboard rows changed on 2026-12-23** (ADR-0012). `Home`, `End` and',
          'type-ahead used to change the value *silently, with the popup shut* — an',
          'SC 3.2.2 question as much as an APG divergence, under a code comment citing',
          '"APG behaviour" that no APG page supports. All three now open the listbox.',
          '',
          '**Known gaps:** option grouping is specified in PRD §9.4 and **not',
          'implemented**; `aria-multiselectable` on a listbox owned by a combobox',
          'trigger has no APG basis (D-7); single-select has no end-to-end coverage,',
          'because the docs app ships only a multi-select.',
          '',
          '**WCAG 2.2 SC covered:** 1.3.1, 1.4.3, 1.4.11, 1.4.13, 2.1.1, 2.1.2, 2.1.4,',
          '2.4.3, 2.4.7, 2.4.11, 2.5.8, 3.2.2, 4.1.2, 4.1.3.',
        ].join('\n'),
      },
    },
  },
};

export default meta;
type Story = StoryObj<AalSelect>;

const native = (extra: string) => () => ({
  props: { options: COUNTRIES },
  template: `<aal-native-select label="Country" [options]="options" ${extra} />`,
  moduleMetadata: { imports: [AalNativeSelect] },
});

const custom = (extra: string) => () => ({
  props: { options: COUNTRIES },
  template: `<aal-select label="Country" [options]="options" ${extra} />`,
  moduleMetadata: { imports: [AalSelect] },
});

export const NativeSelect: Story = {
  render: native(''),
  parameters: {
    docs: { description: { story: 'The recommended default for simple single-select.' } },
  },
};

export const NativeWithHint: Story = {
  render: native('hint="We ship to these countries only."'),
};

export const NativeInvalid: Story = {
  render: native('[required]="true" [touched]="true" error="Choose a country"'),
};

export const CustomSingleSelect: Story = {
  render: custom(''),
  parameters: {
    docs: {
      description: {
        story:
          'Germany is `aria-disabled` rather than removed — a screen-reader user can discover that the option exists and is unavailable, instead of wondering why it is missing.',
      },
    },
  },
};

export const CustomMultiSelect: Story = {
  render: custom('label="Delivery add-ons" [multiple]="true"'),
  parameters: {
    docs: {
      description: {
        story:
          'Announces what changed **and** the running total — "Ireland selected. 2 of 5 selected." A count alone does not say which option moved; a name alone does not say where you are.',
      },
    },
  },
};

export const CustomWithHint: Story = {
  render: custom('hint="Start typing to jump to a country."'),
};
