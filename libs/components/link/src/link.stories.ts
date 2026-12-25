import type { Meta, StoryObj } from '@storybook/angular-vite';
import { AalLink } from './link';

const meta: Meta<AalLink> = {
  title: 'Components/Link',
  component: AalLink,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: [
          'A native `<a href>`. No JavaScript is added to the interaction — the',
          'component exists for the three things authors get wrong often enough that',
          'WebAIM counts them every year: ambiguous link text, unannounced new tabs,',
          'and `aria-current` expressed as a CSS class.',
          '',
          '### Accessibility',
          '',
          '| Aspect | Behaviour |',
          '| --- | --- |',
          '| Element | `<a href>`, always. `href` is required — a link without one drops out of the tab order and the links list |',
          '| Name | Projected content, never a `label` input |',
          '| Keyboard | `Enter` follows. **`Space` does not** — it scrolls the page, and a link that swallowed it would remove a primary means of reading |',
          '| Current | `aria-current` as a typed union, not a class |',
          '',
          '**A new tab is announced before it opens.** `newTab` appends a',
          'visually-hidden "(opens in a new tab)" to the accessible name. This is not',
          'politeness: a new tab silently breaks the Back button, and for a',
          'screen-reader user the first sign is that Back no longer works and the page',
          'they expected is gone. Warning afterwards is useless.',
          '',
          '**Underlines default to on.** Removing one leaves colour as the sole',
          'indicator that text is a link — SC 1.4.1. `underline="false"` is a',
          'documented opt-out for cases with another non-colour indicator, not a',
          'styling preference.',
          '',
          '**WCAG 2.2 SC covered:** 1.3.1, 1.4.1, 1.4.3, 2.1.1, 2.4.4, 2.4.7, 2.5.8, 4.1.2.',
        ].join('\n'),
      },
    },
  },
};

export default meta;
type Story = StoryObj<AalLink>;

const render = (attrs: string, content: string) => () => ({
  template: `<aal-link ${attrs}>${content}</aal-link>`,
  moduleMetadata: { imports: [AalLink] },
});

export const Default: Story = {
  render: render('href="/getting-started"', 'Read the getting-started guide'),
};

export const NewTab: Story = {
  render: render(
    'href="https://www.w3.org/WAI/ARIA/apg/" [newTab]="true"',
    'WAI-ARIA Authoring Practices',
  ),
  parameters: {
    docs: {
      description: {
        story:
          'The accessible name becomes "WAI-ARIA Authoring Practices (opens in a new tab)". Inspect it in the a11y panel rather than trusting the visible text.',
      },
    },
  },
};

export const CurrentPage: Story = {
  render: render('href="/components/link" current="page"', 'Link'),
  parameters: {
    docs: {
      description: {
        story:
          '`aria-current="page"` is not styling. A visual highlight tells a sighted user where they are; this is the only thing that tells everyone else.',
      },
    },
  },
};

export const WithoutUnderline: Story = {
  render: render('href="/nav" [underline]="false"', 'Navigation item'),
  parameters: {
    docs: {
      description: {
        story:
          'A documented opt-out, for contexts where another non-colour indicator already marks the link. Used alone in body text it is an SC 1.4.1 failure.',
      },
    },
  },
};

export const InParagraph: Story = {
  render: () => ({
    template: `<p>
      Inline links inside running text are exempt from SC 2.5.8 under the
      <aal-link href="https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html" [newTab]="true">inline exception</aal-link>,
      which is why this component does not force a 24px box on them.
    </p>`,
    moduleMetadata: { imports: [AalLink] },
  }),
};
