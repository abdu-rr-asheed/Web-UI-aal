import type { Meta, StoryObj } from '@storybook/angular-vite';
import { AalVisuallyHidden } from './visually-hidden';

const meta: Meta<AalVisuallyHidden> = {
  title: 'Components/Visually Hidden',
  component: AalVisuallyHidden,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: [
          'Content present in the accessibility tree and absent from the screen. The',
          'smallest component in the library and the one most often reimplemented',
          'wrongly, because every obvious way of hiding something removes it from the',
          'tree as well.',
          '',
          '| Technique | Visible | In the tree | Focusable |',
          '| --- | --- | --- | --- |',
          '| `display: none` | no | **no** | no |',
          '| `visibility: hidden` | no | **no** | no |',
          '| `hidden` attribute | no | **no** | no |',
          '| `aria-hidden="true"` | yes | **no** | **yes — the dangerous one** |',
          '| the clip technique | no | **yes** | yes |',
          '',
          '`aria-hidden="true"` on a focusable element is the genuinely harmful row:',
          'the element is still reachable by `Tab` while absent from the tree, so a',
          'screen-reader user lands on something that announces nothing at all.',
          '',
          '`white-space: nowrap` in the clip technique is not decoration — without it',
          'a 1px-wide box wraps every word onto its own line, and some screen readers',
          'read the result character by character.',
          '',
          '**Do not use it to hide information from sighted users.** Visually hidden',
          'text is read aloud, so it is a channel *to* assistive technology. Using it',
          'the other way produces interfaces where the screen-reader experience is',
          'richer than the visual one, which is its own failure.',
          '',
          '**WCAG 2.2 SC covered:** 1.3.1, 4.1.2.',
        ].join('\n'),
      },
    },
  },
};

export default meta;
type Story = StoryObj<AalVisuallyHidden>;

export const Default: Story = {
  render: () => ({
    template: `<p>
      This field is required<span aalVisuallyHidden> (required)</span>.
      The asterisk convention is unreadable to anyone whose screen reader does not announce punctuation,
      so the word travels with it.
    </p>`,
    moduleMetadata: { imports: [AalVisuallyHidden] },
  }),
};

export const Focusable: Story = {
  render: () => ({
    template: `<div>
      <p>Press Tab. The hidden link below becomes visible when it, or anything inside it, takes focus.</p>
      <span [aalVisuallyHidden]="true" [focusable]="true"><a href="#elsewhere">A link that reveals itself on focus</a></span>
    </div>`,
    moduleMetadata: { imports: [AalVisuallyHidden] },
  }),
  parameters: {
    docs: {
      description: {
        story:
          'Implemented with `:focus-within` rather than `:focus`, so focus on a descendant reveals it too. This is the mechanism behind the skip link.',
      },
    },
  },
};
