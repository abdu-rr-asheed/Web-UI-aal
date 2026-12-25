import type { Meta, StoryObj } from '@storybook/angular-vite';
import { AalAlert } from './alert';

const meta: Meta<AalAlert> = {
  title: 'Components/Alert',
  component: AalAlert,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: [
          'The APG Alert pattern says less than you would expect, and the gaps matter',
          'more than the content: one sentence of roles, no states table, and a',
          'keyboard section reading **"Not applicable."** in full. What it does say is',
          'emphatic — **"it is crucial they do not affect keyboard focus"** and',
          '**"avoid designing alerts that disappear automatically"**. Both are honoured:',
          'focus is never moved, and auto-dismiss is off by default.',
          '',
          '### Accessibility',
          '',
          '| Aspect | Behaviour |',
          '| --- | --- |',
          '| Region | Rendered **unconditionally**; only its contents change |',
          '| Role | `alert` (assertive) or `status` (polite) |',
          '| Keyboard | None. APG: "Not applicable." |',
          '| Focus | Never moved. This is the failure APG calls crucial to avoid |',
          '',
          '**The region is always in the DOM.** A live region inserted at the same',
          'instant as its text is routinely missed — the screen reader was not watching',
          'the node yet. The conditional is on the *content*, never on the region.',
          '',
          '**The dismiss button sits OUTSIDE the live region.** This was a defect until',
          '2026-12-25: `aria-atomic` presents the whole region as the message, and a',
          'button\u2019s accessible name is part of that text alternative — so an alert',
          'meant to say "Error: payment declined" announced "Error: payment declined,',
          'Dismiss message". APG gives no guidance at all here; the words *interactive*,',
          '*dismiss* and *button* never appear on the pattern page. A dismissible toast,',
          'one of the commonest components on the web, has no normative answer.',
          '',
          '**Tone is never colour alone.** An icon, the border, and a visually-hidden',
          'spoken prefix ("Error: ") travel together (AR-13 / SC 1.4.1).',
          '',
          '**WCAG 2.2 SC covered:** 1.3.1, 1.4.1, 1.4.3, 2.2.1, 2.2.2, 4.1.3.',
        ].join('\n'),
      },
    },
  },
};

export default meta;
type Story = StoryObj<AalAlert>;

const render = (attrs: string) => () => ({
  template: `<aal-alert ${attrs} />`,
  moduleMetadata: { imports: [AalAlert] },
});

export const Info: Story = { render: render('message="Your draft was saved."') };

export const Success: Story = {
  render: render('tone="success" message="Payment received. A receipt is on its way."'),
};

export const Warning: Story = {
  render: render('tone="warning" message="Your session expires in two minutes."'),
};

export const Error: Story = {
  render: render(
    'tone="error" [assertive]="true" message="Payment declined. No money has left your account."',
  ),
  parameters: {
    docs: {
      description: {
        story:
          '`assertive` renders `role="alert"`, which interrupts. Reserve it for information the user must act on now — used for ordinary confirmations it trains people to ignore the one that matters.',
      },
    },
  },
};

export const WithHeading: Story = {
  render: render(
    'tone="error" heading="Three fields need attention" message="Email address, postcode and card number."',
  ),
};

export const Dismissible: Story = {
  render: render('tone="success" [dismissible]="true" message="Settings updated."'),
  parameters: {
    docs: {
      description: {
        story:
          'Inspect the accessibility tree: the dismiss button is a sibling of the live region, not a child of it, so its label is not folded into the announcement.',
      },
    },
  },
};

export const Empty: Story = {
  render: render(''),
  parameters: {
    docs: {
      description: {
        story:
          'No message. The region is still in the DOM — that is the point of this story. Inspect it and you will find an empty `role="status"` waiting to be observed.',
      },
    },
  },
};
