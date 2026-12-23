import type { Meta, StoryObj } from '@storybook/angular-vite';
import { AalNav, type AalNavItem } from './nav';

const ITEMS: AalNavItem[] = [
  { label: 'Overview', href: '#overview' },
  {
    label: 'Components',
    children: [
      { label: 'Button', href: '#button' },
      { label: 'Dialog', href: '#dialog', current: true },
      { label: 'Table', href: '#table' },
    ],
  },
  {
    label: 'Guides',
    children: [
      { label: 'Getting started', href: '#start' },
      { label: 'Migrating from Material', href: '#migration' },
    ],
  },
  { label: 'Changelog', href: '#changelog' },
];

const meta: Meta<AalNav> = {
  title: 'Components/Navigation',
  component: AalNav,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: [
          'Site navigation built on the **Disclosure Navigation Menu** pattern, not',
          '`role="menu"` (ADR-0005).',
          '',
          'This is the most common semantic error in site navigation. `role="menu"` is',
          'for *application* menus — the File/Edit kind — and announcing a list of',
          'links as a menu tells a screen-reader user to expect arrow-key navigation',
          'and `menuitem` semantics that a nav bar does not provide. They then press',
          'arrow keys, nothing happens, and the navigation appears broken.',
          '',
          'For a genuine application menu, use `@aal/components/menu`, which does',
          'implement `role="menu"` correctly.',
          '',
          '### Accessibility',
          '',
          '| Aspect | Behaviour |',
          '| --- | --- |',
          '| Landmark | `<nav>` with `aria-label`, so several navs on a page are distinguishable |',
          '| Structure | A real `<ul>`/`<li>` list, so the count is announced |',
          '| Submenu trigger | `<button aria-expanded aria-controls>` |',
          '| Keyboard | `Tab` through links; `Enter`/`Space` toggle a submenu; `Escape` closes it |',
          '| Current page | `aria-current="page"` on the link, not a class |',
          '',
          '**`aria-current="page"` is not styling.** A visual highlight tells a sighted',
          'user where they are; `aria-current` is the only thing that tells everyone',
          'else, and the two must not drift apart.',
          '',
          '**WCAG 2.2 SC covered:** 1.3.1, 2.1.1, 2.4.1, 2.4.5, 2.4.7, 2.4.8, 2.5.8, 4.1.2.',
        ].join('\n'),
      },
    },
  },
};

export default meta;
type Story = StoryObj<AalNav>;

export const Default: Story = {
  render: () => ({
    props: { items: ITEMS },
    template: `<aal-nav label="Documentation" [items]="items" />`,
    moduleMetadata: { imports: [AalNav] },
  }),
};

export const FlatLinks: Story = {
  render: () => ({
    props: { items: ITEMS.filter((i) => !i.children) },
    template: `<aal-nav label="Footer" [items]="items" />`,
    moduleMetadata: { imports: [AalNav] },
  }),
};
