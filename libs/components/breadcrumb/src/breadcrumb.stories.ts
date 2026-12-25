import type { Meta, StoryObj } from '@storybook/angular-vite';
import { AalBreadcrumb, type AalBreadcrumbItem } from './breadcrumb';

const TRAIL: AalBreadcrumbItem[] = [
  { label: 'Home', href: '/' },
  { label: 'Components', href: '/components' },
  { label: 'Navigation', href: '/components/navigation' },
  { label: 'Breadcrumb' },
];

const meta: Meta<AalBreadcrumb> = {
  title: 'Components/Breadcrumb',
  component: AalBreadcrumb,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: [
          'A four-bullet APG pattern with **no keyboard table** ("Not applicable.") and',
          'no focus rules. Documented at its real size rather than padded to match the',
          'others.',
          '',
          '| Requirement | Qualifier |',
          '| --- | --- |',
          '| Contained in a navigation landmark | required |',
          '| The landmark is labelled | required |',
          '| The current page has `aria-current="page"` | required |',
          '| If the current page is not a link, `aria-current` is **optional** | the page\u2019s only qualifier |',
          '',
          '**The current page is not a link.** A link to the page you are already on is',
          'a navigation that does nothing, so it renders as a `<span>` — which puts it',
          'under that fourth bullet, where `aria-current` is optional. AAL applies it',
          'anyway: announcing "current page" is the whole value of the component for a',
          'screen-reader user.',
          '',
          '**Separators are drawn, not written.** No `\u203a` element exists in the DOM at',
          'all; they are CSS. Announcing a separator between every crumb is redundant',
          'verbosity when the landmark label already says "Breadcrumb".',
          '',
          '**WCAG 2.2 SC covered:** 1.3.1, 2.4.4, 2.4.7, 2.5.8, 4.1.2. Note that',
          '**SC 2.4.8 Location is deliberately absent** — it is Level AAA and outside',
          'this project\u2019s scope, even though a breadcrumb is the canonical technique',
          'for satisfying it.',
        ].join('\n'),
      },
    },
  },
};

export default meta;
type Story = StoryObj<AalBreadcrumb>;

export const Default: Story = {
  render: () => ({
    props: { items: TRAIL },
    template: `<aal-breadcrumb [items]="items" />`,
    moduleMetadata: { imports: [AalBreadcrumb] },
  }),
};

export const TwoLevels: Story = {
  render: () => ({
    props: { items: TRAIL.slice(0, 2).concat([{ label: 'Settings' }]) },
    template: `<aal-breadcrumb [items]="items" />`,
    moduleMetadata: { imports: [AalBreadcrumb] },
  }),
};

export const CustomLandmarkLabel: Story = {
  render: () => ({
    props: { items: TRAIL },
    template: `<aal-breadcrumb label="Documentation breadcrumb" [items]="items" />`,
    moduleMetadata: { imports: [AalBreadcrumb] },
  }),
  parameters: {
    docs: {
      description: {
        story:
          'Several landmarks of the same type on one page must be distinguishable by name, which is why the label is an input rather than a constant.',
      },
    },
  },
};
