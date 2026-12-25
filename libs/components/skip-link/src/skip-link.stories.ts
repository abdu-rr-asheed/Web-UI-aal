import type { Meta, StoryObj } from '@storybook/angular-vite';
import { AalSkipLink } from './skip-link';

const meta: Meta<AalSkipLink> = {
  title: 'Components/Skip Link',
  component: AalSkipLink,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: [
          'SC 2.4.1 Bypass Blocks. Without it, reaching main content on a page with a',
          '30-item navigation costs 30 key presses — on every page. For a',
          'switch-access user, where each activation is a deliberate physical effort,',
          'that is the difference between a usable site and an unusable one.',
          '',
          '**Press `Tab` in the preview below** — the link is clipped until focused.',
          '',
          '### The three failures it prevents',
          '',
          '| Failure | What AAL does |',
          '| --- | --- |',
          '| Hidden with `display: none` | Uses the clip technique. `display: none` removes it from the tab order, so the one control that exists for keyboard users becomes unreachable by keyboard |',
          '| Skips visually but does not move focus | Moves focus explicitly. Otherwise the next `Tab` returns the user to the second nav item — they scrolled past nothing |',
          '| Target cannot hold focus | Applies `tabindex="-1"` to the target on activation: focusable programmatically, still not a tab stop |',
          '',
          '**It must be the first focusable element in the document.** A skip link',
          'placed third skips nothing, so `A11yAssertService` reports it in dev mode.',
          '',
          '**WCAG 2.2 SC covered:** 2.4.1, 2.1.1, 2.4.3, 2.4.7, 2.5.8, 4.1.2.',
        ].join('\n'),
      },
    },
  },
};

export default meta;
type Story = StoryObj<AalSkipLink>;

export const Default: Story = {
  render: () => ({
    template: `
      <aal-skip-link targetId="story-main">Skip to main content</aal-skip-link>
      <nav aria-label="Example"><a href="#a">One</a> · <a href="#b">Two</a> · <a href="#c">Three</a></nav>
      <main id="story-main">
        <h1>Main content</h1>
        <p>Tab from the top of this preview, then press Enter on the skip link. Focus lands here, not on the navigation.</p>
      </main>
    `,
    moduleMetadata: { imports: [AalSkipLink] },
  }),
};
