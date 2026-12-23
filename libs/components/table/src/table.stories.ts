import type { Meta, StoryObj } from '@storybook/angular-vite';
import { AalTable, type AalTableColumn } from './table';

interface Order {
  id: string;
  reference: string;
  customer: string;
  placed: string;
  total: number;
}

const ROWS: Order[] = [
  { id: '1', reference: 'ORD-1041', customer: 'Abara', placed: '2026-12-02', total: 142.5 },
  { id: '2', reference: 'ORD-1042', customer: 'Nakamura', placed: '2026-12-04', total: 89 },
  { id: '3', reference: 'ORD-1043', customer: 'Okonjo', placed: '2026-11-28', total: 1203.75 },
  { id: '4', reference: 'ORD-1044', customer: '', placed: '2026-12-09', total: 56.2 },
];

const COLUMNS: AalTableColumn<Order>[] = [
  {
    id: 'reference',
    header: 'Reference',
    value: (r) => r.reference,
    rowHeader: true,
    sortable: true,
  },
  { id: 'customer', header: 'Customer', value: (r) => r.customer, sortable: true },
  { id: 'placed', header: 'Date placed', value: (r) => r.placed, sortable: true },
  { id: 'total', header: 'Total', value: (r) => r.total, numeric: true, sortable: true },
];

const meta: Meta<AalTable<Order>> = {
  title: 'Components/Table',
  component: AalTable,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: [
          'A **native `<table>`** with `<caption>`, `<th scope="col">` and',
          '`<th scope="row">`. CSS-grid and Flexbox layouts that replace those',
          'elements are rejected (ADR-0006) — they reflow far more easily and produce',
          'markup indistinguishable from the real thing on screen while telling a',
          'screen reader nothing about rows and columns.',
          '',
          '### Accessibility',
          '',
          '| Aspect | Behaviour |',
          '| --- | --- |',
          '| Name | The `<caption>`. A heading above the table looks identical and names nothing. |',
          '| Row identity | The column marked `rowHeader`, as `<th scope="row">` |',
          '| Sorting | A `<button>` **inside** the `<th>`; `aria-sort` on the `<th>` |',
          '| Selection | Checkbox named "Select row: {row header}" — never "Select row 4" |',
          '| Announcements | `role="status"`, rendered always; only its contents change |',
          '',
          '**Sort is two-state** — ascending ↔ descending, never back to unsorted.',
          'Only the sorted column reports a direction; the rest report `none`, so a',
          'screen-reader user is never told two columns are sorted at once.',
          '',
          '**Blanks sort last in both directions.** Ascending puts them after the',
          'values and descending keeps them there, because "no value" is not smaller',
          'than every value — it is absent, and burying it at the top of a descending',
          'sort hides the rows most likely to need attention.',
          '',
          '**A selection checkbox is named by its row header, not its position.** A row',
          'number is meaningless out of context and changes the moment the table is',
          'sorted, so the control\u2019s name would change without the control changing.',
          '',
          '**Mode:** static only. Grid mode — `role="grid"`, cell-by-cell arrow',
          'navigation, one tab stop — is a separate increment and does not exist.',
          '',
          '**WCAG 2.2 SC covered:** 1.3.1, 1.4.10, 2.1.1, 2.4.6, 2.4.7, 2.5.8, 4.1.2, 4.1.3.',
        ].join('\n'),
      },
    },
  },
};

export default meta;
type Story = StoryObj<AalTable<Order>>;

const render = (extra: string) => () => ({
  props: { columns: COLUMNS, rows: ROWS, rowKey: (r: Order) => r.id },
  template: `<aal-table
      caption="Recent orders"
      [columns]="columns" [rows]="rows" [rowKey]="rowKey" ${extra} />`,
  moduleMetadata: { imports: [AalTable] },
});

export const Default: Story = { render: render('') };

export const WithSummary: Story = {
  render: render('summary="Sorted by reference. Four of 128 orders shown."'),
  parameters: {
    docs: {
      description: {
        story: 'The summary renders inside the caption and is referenced by `aria-describedby`.',
      },
    },
  },
};

export const Selectable: Story = {
  render: render('[selectable]="true"'),
  parameters: {
    docs: {
      description: {
        story:
          'The select-all checkbox is tri-state: `aria-checked="mixed"` when some but not all rows are selected. Row four has no customer name, which is also the blanks-sort-last case.',
      },
    },
  },
};

export const Loading: Story = { render: render('[loading]="true"') };

export const Empty: Story = {
  render: () => ({
    props: { columns: COLUMNS, rows: [], rowKey: (r: Order) => r.id },
    template: `<aal-table
        caption="Recent orders"
        [columns]="columns" [rows]="rows" [rowKey]="rowKey"
        emptyMessage="No orders in the last 30 days." />`,
    moduleMetadata: { imports: [AalTable] },
  }),
  parameters: {
    docs: {
      description: {
        story:
          'The table and its headers stay in the accessibility tree. Replacing the whole table with a paragraph would leave a screen-reader user unable to tell an empty table from a failed one.',
      },
    },
  },
};
