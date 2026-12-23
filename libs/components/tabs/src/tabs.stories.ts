import type { Meta, StoryObj } from '@storybook/angular-vite';
import { AalTab, AalTabs } from './tabs';

interface TabsArgs {
  label: string;
  orientation: 'horizontal' | 'vertical';
  activation: 'manual' | 'automatic';
  selectedIndex: number;
}

const meta: Meta<TabsArgs> = {
  title: 'Components/Tabs',
  component: AalTabs,
  tags: ['autodocs'],
  argTypes: {
    label: {
      control: 'text',
      description:
        'Required. Names the `tablist` — without it a screen-reader user hears "tab list" with no idea what it organises.',
    },
    orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
    activation: {
      control: 'inline-radio',
      options: ['manual', 'automatic'],
      description: 'Defaults to `manual` (ADR-0008).',
    },
  },
  parameters: {
    docs: {
      description: {
        component: [
          '### Accessibility',
          '',
          '| Aspect | Behaviour |',
          '| --- | --- |',
          '| Tab list | One tab stop, roving `tabindex` |',
          '| `→` / `←` | Move between tabs, wrapping, skipping disabled ones |',
          '| `↓` / `↑` | The same when `orientation="vertical"` |',
          '| `Home` / `End` | First / last tab |',
          '| `Enter` / `Space` | Activates the focused tab (manual activation) |',
          '| `Delete` | Closes a closeable tab, moving focus to a neighbour — never to `<body>` |',
          '| RTL | `→` and `←` invert; `↓` and `↑` do not |',
          '',
          '**Manual activation is the default** (ADR-0008). With automatic activation,',
          'arrowing through tabs activates each one in passing — fine for cheap panels,',
          'actively hostile when a panel is expensive or loads data, because the user',
          'arrowing past three tabs triggers three loads they did not ask for.',
          '',
          '**Disabled tabs use `aria-disabled`, not the native `disabled` attribute.**',
          'A natively-disabled tab is unfocusable, so a screen-reader user cannot',
          'discover that it exists. It is skipped by arrow keys and refuses selection,',
          'but it is still there to be found.',
          '',
          '**Re-entering the list lands on the tab the user left**, not the first one.',
          '',
          '**WCAG 2.2 SC covered:** 1.3.1, 2.1.1, 2.4.3, 2.4.6, 2.4.7, 2.5.8, 4.1.2.',
        ].join('\n'),
      },
    },
  },
};

export default meta;
type Story = StoryObj<TabsArgs>;

const panels = `
  <aal-tab label="Details"><p>Your account details.</p></aal-tab>
  <aal-tab label="Security"><p>Password and two-factor settings.</p></aal-tab>
  <aal-tab label="Billing"><p>Invoices and payment methods.</p></aal-tab>
`;

const render =
  (attrs: string, content = panels) =>
  () => ({
    template: `<aal-tabs label="Account settings" ${attrs}>${content}</aal-tabs>`,
    moduleMetadata: { imports: [AalTabs, AalTab] },
  });

export const Manual: Story = { render: render('activation="manual"') };

export const Automatic: Story = {
  render: render('activation="automatic"'),
  parameters: {
    docs: {
      description: {
        story:
          'Arrow keys activate as they move. Appropriate only when every panel is cheap to render — see ADR-0008 for the trade-off.',
      },
    },
  },
};

export const Vertical: Story = { render: render('orientation="vertical"') };

export const WithDisabledTab: Story = {
  render: render(
    '',
    `
      <aal-tab label="Details"><p>Your account details.</p></aal-tab>
      <aal-tab label="Security" [disabled]="true"><p>Unavailable.</p></aal-tab>
      <aal-tab label="Billing"><p>Invoices and payment methods.</p></aal-tab>
    `,
  ),
  parameters: {
    docs: {
      description: {
        story:
          '`aria-disabled`, so the tab is still discoverable. Arrow keys skip it and it refuses selection.',
      },
    },
  },
};

export const Closeable: Story = {
  render: render(
    '',
    `
      <aal-tab label="index.ts" [closeable]="true"><p>Editor pane one.</p></aal-tab>
      <aal-tab label="styles.css" [closeable]="true"><p>Editor pane two.</p></aal-tab>
    `,
  ),
  parameters: {
    docs: {
      description: {
        story:
          'Each closeable tab carries a visually-hidden ", press Delete to close". An icon alone tells a screen-reader user nothing about which key to press.',
      },
    },
  },
};
