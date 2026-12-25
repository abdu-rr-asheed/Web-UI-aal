import type { Meta, StoryObj } from '@storybook/angular-vite';
import { AalDisclosure } from './disclosure';

const meta: Meta<AalDisclosure> = {
  title: 'Components/Disclosure',
  component: AalDisclosure,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: [
          'The smallest pattern in the APG: **two keyboard rows**, one required state,',
          'one optional property. Documented at its real size.',
          '',
          '| Key | Result | Source |',
          '| --- | --- | --- |',
          '| `Enter` | Toggles the content | pattern |',
          '| `Space` | Toggles the content | pattern |',
          '| `Tab` | Moves focus to the button | example only |',
          '',
          'That is the whole table. No arrows, no `Home`/`End`, and — importantly —',
          '**no `Escape`**.',
          '',
          '### Two things this does NOT do',
          '',
          '**`Escape` does not close it.** The PRD said it did; the component binds no',
          'keys at all. APG backs the code rather than the old spec — `Escape` appears',
          'only in the *Disclosure Navigation* example, not in the Disclosure pattern.',
          'Corrected in the PRD on 2026-12-25, and still an open decision.',
          '',
          '**Focus does not move into the panel.** APG specifies nothing about focus',
          'for this pattern, and by omission it stays on the trigger. The PRD claimed',
          'otherwise; also corrected.',
          '',
          '### `role="region"` on the panel is AAL\u2019s addition',
          '',
          'APG prescribes no role for disclosure content; its example uses a bare',
          '`<div>`. A named region is a **landmark**, so an FAQ page of twenty',
          'disclosures produces twenty landmarks in the screen-reader landmark list.',
          'Defensible for one large panel, wrong for twenty small ones, and the',
          'component cannot tell which it is.',
          '',
          '**WCAG 2.2 SC covered:** 1.3.1, 2.1.1, 2.4.7, 2.5.8, 4.1.2. Note that',
          '**SC 1.4.13 is deliberately absent** — it governs content triggered by',
          'hover or focus, and a click-toggled disclosure is outside its scope.',
        ].join('\n'),
      },
    },
  },
};

export default meta;
type Story = StoryObj<AalDisclosure>;

export const Collapsed: Story = {
  render: () => ({
    template: `<aal-disclosure summary="Delivery options">
      <p>Standard delivery arrives in 3–5 working days. Express is next day.</p>
    </aal-disclosure>`,
    moduleMetadata: { imports: [AalDisclosure] },
  }),
};

export const Expanded: Story = {
  render: () => ({
    template: `<aal-disclosure summary="Delivery options" [expanded]="true">
      <p>Standard delivery arrives in 3–5 working days. Express is next day.</p>
    </aal-disclosure>`,
    moduleMetadata: { imports: [AalDisclosure] },
  }),
};

export const Disabled: Story = {
  render: () => ({
    template: `<aal-disclosure summary="Unavailable section" [disabled]="true">
      <p>Never reachable.</p>
    </aal-disclosure>`,
    moduleMetadata: { imports: [AalDisclosure] },
  }),
};

export const SeveralTogether: Story = {
  render: () => ({
    template: `<div>
      <aal-disclosure summary="How do I track my order?"><p>A link is in your confirmation email.</p></aal-disclosure>
      <aal-disclosure summary="Can I change my address?"><p>Yes, until the order ships.</p></aal-disclosure>
      <aal-disclosure summary="What is the returns window?"><p>Thirty days.</p></aal-disclosure>
    </div>`,
    moduleMetadata: { imports: [AalDisclosure] },
  }),
  parameters: {
    docs: {
      description: {
        story:
          'The landmark-pollution case: three panels, three named regions. Open the screen-reader landmark list and this is where the open design question becomes concrete.',
      },
    },
  },
};
