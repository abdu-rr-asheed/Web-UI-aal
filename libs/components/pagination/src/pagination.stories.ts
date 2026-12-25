import type { Meta, StoryObj } from '@storybook/angular-vite';
import { AalPagination } from './pagination';

const meta: Meta<AalPagination> = {
  title: 'Components/Pagination',
  component: AalPagination,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: [
          '### Accessibility',
          '',
          '| Aspect | Behaviour |',
          '| --- | --- |',
          '| Landmark | `<nav aria-label="Pagination">` |',
          '| Current page | `aria-current="page"` |',
          '| Page name | `aria-label="Page 7"` — the visible text is a bare number, which announces as "7" with no indication of what 7 is |',
          '| Previous / Next | `aria-disabled`, **not** the native `disabled` attribute |',
          '| Ellipsis | `aria-hidden` — a gap marker is decoration |',
          '',
          '**Why `aria-disabled` rather than `disabled`:** a natively disabled button',
          'leaves the tab order entirely. On page 1 "Previous" would simply vanish, so',
          'a screen-reader user would find the control missing rather than',
          'present-and-unavailable — and would have no way to learn they are on the',
          'first page from the controls themselves.',
          '',
          '**Not a composite widget.** Arrow-key navigation between page numbers would',
          'be wrong: these are links in a landmark, not a tab list, and binding arrows',
          'would take away the browser\u2019s own caret navigation for nothing.',
          '',
          '**Focus is never stolen on page change.** The component announces the new',
          'page politely; where focus goes next belongs to the consumer\u2019s routing.',
          '',
          '**WCAG 2.2 SC covered:** 1.3.1, 2.1.1, 2.4.3, 2.4.7, 2.4.8, 2.5.8, 4.1.2, 4.1.3.',
        ].join('\n'),
      },
    },
  },
};

export default meta;
type Story = StoryObj<AalPagination>;

const render = (attrs: string) => () => ({
  template: `<aal-pagination [totalPages]="12" ${attrs} />`,
  moduleMetadata: { imports: [AalPagination] },
});

export const MiddlePage: Story = { render: render('[page]="6"') };

export const FirstPage: Story = {
  render: render('[page]="1"'),
  parameters: {
    docs: {
      description: {
        story:
          '"Previous" carries `aria-disabled="true"` and stays in the tab order, so it can be found and reported as unavailable.',
      },
    },
  },
};

export const LastPage: Story = { render: render('[page]="12"') };

export const FewPages: Story = {
  render: () => ({
    template: `<aal-pagination [totalPages]="3" [page]="2" />`,
    moduleMetadata: { imports: [AalPagination] },
  }),
  parameters: {
    docs: { description: { story: 'No ellipsis when every page fits.' } },
  },
};
