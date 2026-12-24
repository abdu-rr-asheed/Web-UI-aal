import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { provideAal } from '@aal/a11y-core';
import { AalTable } from './table';
import type { AalTableColumn } from './table';
import { accessibleName, expectNoA11yViolations } from '../../../../testing/a11y';

/**
 * Data table — static mode (PRD §9.8, APG Table).
 *
 * Every query here is by ROLE, which for a table is the whole point: if
 * `getByRole('rowheader')` cannot find the cell that identifies a row, neither
 * can the screen-reader command that reads it. A DOM-shaped assertion would
 * pass on markup that produces no table in the accessibility tree at all.
 */

interface Person {
  readonly id: string;
  readonly surname: string;
  readonly department: string;
  readonly headcount: number;
}

const PEOPLE: Person[] = [
  { id: 'p1', surname: 'Okonkwo', department: 'Research', headcount: 9 },
  { id: 'p2', surname: 'Abara', department: 'Delivery', headcount: 10 },
  { id: 'p3', surname: 'Zhang', department: 'Research', headcount: 2 },
];

const COLUMNS: AalTableColumn<Person>[] = [
  { id: 'surname', header: 'Surname', value: (r) => r.surname, sortable: true, rowHeader: true },
  { id: 'department', header: 'Department', value: (r) => r.department },
  {
    id: 'headcount',
    header: 'Headcount',
    value: (r) => r.headcount,
    sortable: true,
    numeric: true,
  },
];

@Component({
  selector: 'aal-table-host',
  standalone: true,
  imports: [AalTable],
  template: `
    <aal-table
      caption="Team directory"
      [summary]="summary()"
      [columns]="columns"
      [rows]="rows()"
      [rowKey]="rowKey"
      [selectable]="selectable()"
      [loading]="loading()"
      (selectionChange)="selected.set($event)"
    />
  `,
})
class TableHost {
  readonly columns = COLUMNS;
  readonly rows = signal<Person[]>(PEOPLE);
  readonly selectable = signal(false);
  readonly loading = signal(false);
  readonly summary = signal('');
  readonly selected = signal<readonly string[]>([]);
  readonly rowKey = (row: Person) => row.id;
}

const setup = async () => {
  const result = await render(TableHost, { providers: [provideAal({ assertions: 'off' })] });
  const settle = async () => {
    result.fixture.detectChanges();
    await result.fixture.whenStable();
    result.fixture.detectChanges();
  };
  await settle();
  return { ...result, settle, user: userEvent.setup() };
};

/**
 * Row-identifying cells, in rendered order, by ACCESSIBLE NAME.
 *
 * Not `textContent`: every cell also carries the repeated column heading used
 * by the stacked layout, which is `aria-hidden` and so must not reach the
 * name. Reading textContent here returned "SurnameAbara" and would have let a
 * regression in that aria-hidden pass unnoticed — the helper is asserting the
 * same thing a screen reader would hear.
 */
const surnamesInOrder = () => screen.getAllByRole('rowheader').map((el) => accessibleName(el));

describe('AalTable', () => {
  describe('native table semantics (SC 1.3.1, ADR-0006)', () => {
    it('exposes a table named by its caption', async () => {
      // The <caption> IS the accessible name. A heading above the table looks
      // the same and names nothing.
      await setup();
      expect(screen.getByRole('table', { name: /Team directory/ })).toBeTruthy();
    });

    it('exposes a column header per column', async () => {
      await setup();
      expect(screen.getAllByRole('columnheader')).toHaveLength(3);
      expect(screen.getByRole('columnheader', { name: /Surname/ })).toBeTruthy();
    });

    it('exposes the identifying cell of each row as a ROW HEADER', async () => {
      // th scope="row", not a plain cell. This is what lets a screen reader
      // say which row the user is in while moving across it.
      await setup();
      expect(screen.getAllByRole('rowheader')).toHaveLength(3);
      expect(screen.getByRole('rowheader', { name: 'Okonkwo' })).toBeTruthy();
    });

    it('keeps the stacked-layout label OUT of the accessible name', async () => {
      // Each cell repeats its column heading for the 320px stacked layout.
      // That repetition is for the sighted user, whose column alignment is
      // gone; the accessibility tree already associates cell to header, so
      // reading it again would announce every heading twice.
      await setup();

      const rowHeader = screen.getByRole('rowheader', { name: 'Okonkwo' });
      expect(rowHeader.textContent).toContain('Surname');
      expect(accessibleName(rowHeader)).toBe('Okonkwo');
    });

    it('scopes its headers, so the association is explicit', async () => {
      const { container } = await setup();
      expect(container.querySelector('thead th')?.getAttribute('scope')).toBe('col');
      expect(container.querySelector('tbody th')?.getAttribute('scope')).toBe('row');
    });

    it('exposes one row per record, plus the header row', async () => {
      await setup();
      expect(screen.getAllByRole('row')).toHaveLength(4);
    });
  });

  describe('Sorting — the control is a BUTTON inside the header', () => {
    it('renders a button, leaving the header a header', async () => {
      // A click handler on the th would give one element both roles and take
      // it out of the table's header model.
      await setup();
      expect(screen.getByRole('button', { name: /Surname/ })).toBeTruthy();
    });

    it('offers no sort control on a column that is not sortable', async () => {
      await setup();
      expect(screen.queryByRole('button', { name: /Department/ })).toBeNull();
    });

    it('reports aria-sort="none" on a sortable column that is not sorted', async () => {
      await setup();
      expect(screen.getByRole('columnheader', { name: /Surname/ }).getAttribute('aria-sort')).toBe(
        'none',
      );
    });

    it('sets no aria-sort at all on an unsortable column', async () => {
      await setup();
      expect(
        screen.getByRole('columnheader', { name: /Department/ }).hasAttribute('aria-sort'),
      ).toBe(false);
    });

    it('sorts ascending on the first press, and REORDERS the rows', async () => {
      const { user, settle } = await setup();
      await user.click(screen.getByRole('button', { name: /Surname/ }));
      await settle();

      expect(screen.getByRole('columnheader', { name: /Surname/ }).getAttribute('aria-sort')).toBe(
        'ascending',
      );
      expect(surnamesInOrder()).toEqual(['Abara', 'Okonkwo', 'Zhang']);
    });

    it('flips direction on the second press', async () => {
      const { user, settle } = await setup();
      const button = screen.getByRole('button', { name: /Surname/ });

      await user.click(button);
      await settle();
      await user.click(screen.getByRole('button', { name: /Surname/ }));
      await settle();

      expect(screen.getByRole('columnheader', { name: /Surname/ }).getAttribute('aria-sort')).toBe(
        'descending',
      );
      expect(surnamesInOrder()).toEqual(['Zhang', 'Okonkwo', 'Abara']);
    });

    it('sorts numbers numerically, not as text', async () => {
      // String ordering would put 10 before 9.
      const { user, settle } = await setup();
      await user.click(screen.getByRole('button', { name: /Headcount/ }));
      await settle();

      expect(surnamesInOrder()).toEqual(['Zhang', 'Okonkwo', 'Abara']);
    });

    it('marks only ONE column sorted at a time', async () => {
      const { user, settle } = await setup();
      await user.click(screen.getByRole('button', { name: /Surname/ }));
      await settle();
      await user.click(screen.getByRole('button', { name: /Headcount/ }));
      await settle();

      expect(screen.getByRole('columnheader', { name: /Surname/ }).getAttribute('aria-sort')).toBe(
        'none',
      );
      expect(
        screen.getByRole('columnheader', { name: /Headcount/ }).getAttribute('aria-sort'),
      ).toBe('ascending');
    });

    it('does not mutate the array the consumer passed in', async () => {
      const { user, settle } = await setup();
      const before = [...PEOPLE];

      await user.click(screen.getByRole('button', { name: /Surname/ }));
      await settle();

      expect(PEOPLE).toEqual(before);
    });

    it('conveys direction by more than the icon (AR-13)', async () => {
      // aria-sort carries it for assistive technology; the arrow is decorative
      // and marked so.
      const { user, settle, container } = await setup();
      await user.click(screen.getByRole('button', { name: /Surname/ }));
      await settle();

      expect(container.querySelector('.aal-table__sort-icon')?.getAttribute('aria-hidden')).toBe(
        'true',
      );
    });
  });

  describe('Row selection names the ROW, not its position', () => {
    const selectable = async () => {
      const r = await setup();
      r.fixture.componentInstance.selectable.set(true);
      await r.settle();
      return r;
    };

    it('names each checkbox after the row-identifying cell', async () => {
      // "Select row: 4" is meaningless out of context, and the number changes
      // the moment the table is sorted — so the control's name would change
      // without the row it acts on changing at all.
      await selectable();
      expect(screen.getByRole('checkbox', { name: 'Select row: Okonkwo' })).toBeTruthy();
    });

    it('keeps the name attached to the row across a sort', async () => {
      const { user, settle } = await selectable();
      await user.click(screen.getByRole('button', { name: /Surname/ }));
      await settle();

      expect(screen.getByRole('checkbox', { name: 'Select row: Okonkwo' })).toBeTruthy();
    });

    it('reports the selection by row key', async () => {
      const { fixture, user, settle } = await selectable();
      await user.click(screen.getByRole('checkbox', { name: 'Select row: Zhang' }));
      await settle();

      expect(fixture.componentInstance.selected()).toEqual(['p3']);
    });

    it('offers a named select-all control', async () => {
      await selectable();
      expect(screen.getByRole('checkbox', { name: 'Select all rows' })).toBeTruthy();
    });

    it('shows select-all as INDETERMINATE for a partial selection', async () => {
      // Showing it checked would tell the user something untrue, and a bulk
      // action taken on that belief is destructive.
      const { user, settle } = await selectable();
      await user.click(screen.getByRole('checkbox', { name: 'Select row: Zhang' }));
      await settle();

      // Asserts the native property, not an aria-checked attribute: AAL stopped
      // writing one on 2026-12-23 (D-C4) because on a native checkbox the
      // platform owns that state and `aria-checked` is ignored outright. jsdom
      // does not implement the property-to-mixed mapping, so the computed state
      // is asserted in a real browser by e2e/keyboard/radio-group.spec.ts.
      const all = screen.getByRole<HTMLInputElement>('checkbox', { name: 'Select all rows' });
      expect(all.indeterminate).toBe(true);
      expect(all.hasAttribute('aria-checked')).toBe(false);
    });

    it('selects every row, then clears them', async () => {
      const { fixture, user, settle } = await selectable();
      const all = () => screen.getByRole('checkbox', { name: 'Select all rows' });

      await user.click(all());
      await settle();
      expect(fixture.componentInstance.selected()).toHaveLength(3);

      await user.click(all());
      await settle();
      expect(fixture.componentInstance.selected()).toHaveLength(0);
    });

    it('renders no selection controls when selection is off', async () => {
      await setup();
      expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
    });
  });

  describe('status region (SC 4.1.3)', () => {
    it('renders the live region even with nothing to say', async () => {
      // A region added to the DOM at the same moment as its text is frequently
      // never announced, because the screen reader was not yet observing it.
      const { container } = await setup();
      expect(container.querySelector('[role="status"]')).not.toBeNull();
    });

    it('is polite, never assertive', async () => {
      const { container } = await setup();
      expect(container.querySelector('[role="status"]')?.getAttribute('aria-live')).toBe('polite');
    });

    it('announces an empty table rather than showing silence', async () => {
      const { fixture, settle, container } = await setup();
      fixture.componentInstance.rows.set([]);
      await settle();

      expect(container.querySelector('[role="status"]')?.textContent).toContain('No rows to show');
    });

    it('keeps the table in the tree while loading, and says so', async () => {
      // Removing it would take the whole structure out from under a
      // screen-reader user mid-read.
      const { fixture, settle, container } = await setup();
      fixture.componentInstance.loading.set(true);
      await settle();

      expect(screen.getByRole('table', { name: /Team directory/ })).toBeTruthy();
      expect(screen.getByRole('table').getAttribute('aria-busy')).toBe('true');
      expect(container.querySelector('[role="status"]')?.textContent).toContain('Loading');
    });
  });

  describe('empty state', () => {
    it('still exposes the table and its headers', async () => {
      const { fixture, settle } = await setup();
      fixture.componentInstance.rows.set([]);
      await settle();

      expect(screen.getByRole('table', { name: /Team directory/ })).toBeTruthy();
      expect(screen.getAllByRole('columnheader')).toHaveLength(3);
    });

    it('explains itself in a cell spanning the table', async () => {
      const { fixture, settle } = await setup();
      fixture.componentInstance.rows.set([]);
      await settle();

      expect(screen.getByRole('cell', { name: 'No rows to show' })).toBeTruthy();
    });
  });

  describe('axe — every documented state (TR-01)', () => {
    it('is clean by default', async () => {
      const { container } = await setup();
      await expectNoA11yViolations(container, 'default');
    });

    it('is clean when sorted', async () => {
      const { container, user, settle } = await setup();
      await user.click(screen.getByRole('button', { name: /Surname/ }));
      await settle();
      await expectNoA11yViolations(container, 'sorted');
    });

    it('is clean when selectable', async () => {
      const { container, fixture, settle } = await setup();
      fixture.componentInstance.selectable.set(true);
      await settle();
      await expectNoA11yViolations(container, 'selectable');
    });

    it('is clean with a partial selection', async () => {
      const { container, fixture, settle, user } = await setup();
      fixture.componentInstance.selectable.set(true);
      await settle();
      await user.click(screen.getByRole('checkbox', { name: 'Select row: Zhang' }));
      await settle();
      await expectNoA11yViolations(container, 'partial selection');
    });

    it('is clean when empty', async () => {
      const { container, fixture, settle } = await setup();
      fixture.componentInstance.rows.set([]);
      await settle();
      await expectNoA11yViolations(container, 'empty');
    });

    it('is clean while loading', async () => {
      const { container, fixture, settle } = await setup();
      fixture.componentInstance.loading.set(true);
      await settle();
      await expectNoA11yViolations(container, 'loading');
    });

    it('is clean with a summary', async () => {
      const { container, fixture, settle } = await setup();
      fixture.componentInstance.summary.set('Headcount as at December 2026.');
      await settle();
      await expectNoA11yViolations(container, 'summary');
    });
  });
});
