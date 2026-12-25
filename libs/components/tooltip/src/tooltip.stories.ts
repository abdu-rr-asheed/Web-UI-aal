import type { Meta, StoryObj } from '@storybook/angular-vite';
import { AalTooltip } from './tooltip';

const meta: Meta<AalTooltip> = {
  title: 'Components/Tooltip',
  component: AalTooltip,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: [
          '> **Read this before citing APG for this component.** The APG Tooltip page',
          '> carries a banner: *"This design pattern is work in progress; it does not',
          '> yet have task force consensus."* **There is no example page** — the URL',
          '> where one would be returns HTTP 404.',
          '',
          'So this component is specified primarily by **SC 1.4.13** and **AR-21**,',
          'with APG as a secondary and incomplete source. APG gives exactly one',
          'keyboard row (`Escape`) and two attributes (`role="tooltip"`,',
          '`aria-describedby`).',
          '',
          '### What SC 1.4.13 requires that APG does not mention',
          '',
          '| Requirement | APG | AAL |',
          '| --- | --- | --- |',
          '| **Dismissible** without moving pointer or focus | yes | yes |',
          '| **Hoverable** — the pointer can move onto the tooltip | yes | yes |',
          '| **Persistent** until dismissed or the trigger blurs | **silent** | yes |',
          '',
          'A library implementing exactly the APG Tooltip page would **fail SC 1.4.13**',
          'on persistence. Worth stating plainly.',
          '',
          '### Accessibility',
          '',
          '| Aspect | Behaviour |',
          '| --- | --- |',
          '| Keyboard | `Escape` dismisses, without moving focus |',
          '| Shows on | hover **and focus** — a keyboard user gets it too |',
          '| Focus | Never enters the tooltip. APG is explicit |',
          '| Relationship | `aria-describedby`, never `aria-labelledby` |',
          '',
          '**Never the sole source of an accessible name.** `aria-describedby` is a',
          '*description*: a control whose only label lives in a tooltip is unnamed for',
          'anyone who never triggers one — which includes most touch users, since there',
          'is no hover on a touchscreen. This rule is AAL\u2019s, not APG\u2019s.',
          '',
          '**Known gap:** the trigger is identified by taking the first focusable',
          'descendant in DOM order. With one projected control that is correct; with',
          'two it is arbitrary. See `docs/patterns/tooltip.md`.',
          '',
          '**WCAG 2.2 SC covered:** 1.4.13, 2.1.1, 4.1.2.',
        ].join('\n'),
      },
    },
  },
};

export default meta;
type Story = StoryObj<AalTooltip>;

export const OnAButton: Story = {
  render: () => ({
    template: `<aal-tooltip text="Saves without closing the document">
      <button type="button">Apply</button>
    </aal-tooltip>`,
    moduleMetadata: { imports: [AalTooltip] },
  }),
  parameters: {
    docs: {
      description: {
        story:
          'Tab to the button rather than hovering — the tooltip appears on focus, which is the half most implementations miss.',
      },
    },
  },
};

export const DescribesRatherThanNames: Story = {
  render: () => ({
    template: `<aal-tooltip text="Opens in a new window">
      <button type="button">Preview</button>
    </aal-tooltip>`,
    moduleMetadata: { imports: [AalTooltip] },
  }),
  parameters: {
    docs: {
      description: {
        story:
          'The accessible name stays "Preview"; the tooltip becomes the description. Check the a11y panel: if the tooltip were the name, a touch user would have an unlabelled button.',
      },
    },
  },
};

export const Disabled: Story = {
  render: () => ({
    template: `<aal-tooltip text="This never appears" [disabled]="true">
      <button type="button">No tooltip</button>
    </aal-tooltip>`,
    moduleMetadata: { imports: [AalTooltip] },
  }),
};
