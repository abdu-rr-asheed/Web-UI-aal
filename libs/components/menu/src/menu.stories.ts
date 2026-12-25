import type { Meta, StoryObj } from '@storybook/angular-vite';
import { AalMenu } from './menu';
import type { AalMenuItem } from '@aal/primitives/menu';

const ACTIONS: AalMenuItem[] = [
  { value: 'rename', label: 'Rename' },
  { value: 'duplicate', label: 'Duplicate' },
  { value: 'export', label: 'Export as PDF', disabled: true },
  { value: 'delete', label: 'Delete', separatorBefore: true },
];

const meta: Meta<AalMenu> = {
  title: 'Components/Menu Button',
  component: AalMenu,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: [
          '**This is where `role="menu"` is correct.** AAL builds site navigation as a',
          'Disclosure Navigation Menu instead (ADR-0005), because announcing a list of',
          'links as a menu promises arrow-key semantics a nav bar does not provide.',
          'A menu button is the other case: actions on the current page, the File/Edit',
          'kind, and the full keyboard model comes with it.',
          '',
          'The variant implemented is the **menu-button menu** — no menubar, no',
          'submenus — so `\u2192` and `\u2190` are no-ops here, which APG states explicitly.',
          '',
          '### Keyboard',
          '',
          '| Key | Result |',
          '| --- | --- |',
          '| `Enter` / `Space` / `\u2193` | Open, focus the **first** item |',
          '| `\u2191` | Open, focus the **last** item |',
          '| `\u2193` / `\u2191` when open | Move, wrapping |',
          '| `Home` / `End` | First / last item |',
          '| printable characters | Type-ahead, buffered over 500 ms |',
          '| `Enter` / `Space` | Activate, close, return focus to the trigger |',
          '| `Escape` | Close, return focus to the trigger |',
          '| `Tab` | Leave the widget and close |',
          '',
          '**Focus moves into the menu on open.** APG is explicit that authors must do',
          'this, because `Tab` does not enter a menu.',
          '',
          '**Two divergences from APG, both open and both recorded.** Disabled items',
          'are *skipped* here; APG says they should be focusable-but-not-activatable,',
          'so a screen-reader user can discover that an action exists and is',
          'unavailable. And the active item carries `tabindex="0"` where APG\u2019s',
          'examples keep every item at `-1`, which adds a document tab stop. Both are',
          'rendered keyboard behaviour and therefore semver-major to change',
          '(ADR-0010). See `docs/patterns/menu.md`.',
          '',
          '**SC 2.1.4 Character Key Shortcuts does not apply** — type-ahead is live',
          'only while the widget has focus, which is the criterion\u2019s own exception.',
          'Stated because it is commonly misapplied.',
          '',
          '**WCAG 2.2 SC covered:** 1.3.1, 1.4.3, 1.4.11, 2.1.1, 2.1.2, 2.4.3, 2.4.7, 2.4.11, 2.5.8, 4.1.2.',
        ].join('\n'),
      },
    },
  },
};

export default meta;
type Story = StoryObj<AalMenu>;

export const Default: Story = {
  render: () => ({
    props: { items: ACTIONS },
    template: `<aal-menu label="Document actions" [items]="items" />`,
    moduleMetadata: { imports: [AalMenu] },
  }),
};

export const WithDisabledItem: Story = {
  render: () => ({
    props: { items: ACTIONS },
    template: `<aal-menu label="Document actions" [items]="items" />`,
    moduleMetadata: { imports: [AalMenu] },
  }),
  parameters: {
    docs: {
      description: {
        story:
          '"Export as PDF" is disabled. Arrow past it and note that it is skipped entirely — AAL\u2019s current behaviour, and a divergence from APG, which says it should take focus and announce as unavailable.',
      },
    },
  },
};

export const WithSeparator: Story = {
  render: () => ({
    props: { items: ACTIONS },
    template: `<aal-menu label="Document actions" [items]="items" />`,
    moduleMetadata: { imports: [AalMenu] },
  }),
  parameters: {
    docs: {
      description: {
        story:
          '"Delete" is separated from the safe actions above it. Separators are neither focusable nor interactive, per APG.',
      },
    },
  },
};

export const Disabled: Story = {
  render: () => ({
    props: { items: ACTIONS },
    template: `<aal-menu label="Document actions" [items]="items" [disabled]="true" />`,
    moduleMetadata: { imports: [AalMenu] },
  }),
};
