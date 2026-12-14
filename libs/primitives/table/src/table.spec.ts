import { TestBed } from '@angular/core/testing';
import { provideAal } from '@aal/a11y-core';
import { AalTableState, compareCellValues } from './table';

/**
 * Data table state (PRD §9.8, APG Table).
 *
 * Headless: no host component, no DOM. Everything here is a rule about what
 * sorting and selection MEAN — the parts that reach the accessibility tree or
 * get spoken — rather than about how the table is drawn.
 */
const make = () => {
  TestBed.configureTestingModule({ providers: [provideAal({ assertions: 'off' }), AalTableState] });
  return TestBed.inject(AalTableState);
};

const ROWS = ['r1', 'r2', 'r3'];

describe('compareCellValues', () => {
  it('orders numbers numerically, not as text', () => {
    expect(compareCellValues(9, 10)).toBeLessThan(0);
  });

  it('orders numeric strings the way a reader expects', () => {
    // Plain string comparison puts "Item 10" before "Item 9".
    expect(compareCellValues('Item 9', 'Item 10')).toBeLessThan(0);
  });

  it('ignores case', () => {
    expect(compareCellValues('apple', 'Banana')).toBeLessThan(0);
  });

  it.each([null, undefined, ''])('sorts %p last, whichever side it is on', (blank) => {
    // Deliberate asymmetry: a user asking for A-Z wants to see the names, not
    // three blank rows first.
    expect(compareCellValues(blank, 'Anything')).toBeGreaterThan(0);
    expect(compareCellValues('Anything', blank)).toBeLessThan(0);
  });

  it('treats two blanks as equal', () => {
    expect(compareCellValues(null, '')).toBe(0);
  });
});

describe('AalTableState', () => {
  describe('identity', () => {
    it('generates distinct ids for the table, caption and status region', () => {
      const state = make();
      expect(new Set([state.tableId, state.captionId, state.statusId]).size).toBe(3);
    });

    it('generates a distinct id per column header', () => {
      const state = make();
      expect(state.headerId('surname')).not.toBe(state.headerId('forename'));
    });
  });

  describe('aria-sort reports exactly one sorted column', () => {
    it('starts with no column sorted', () => {
      const state = make();
      expect(state.sortColumn()).toBeNull();
      expect(state.sortDirectionFor('surname')).toBe('none');
    });

    it('reports a direction ONLY for the sorted column', () => {
      // A direction on two headers claims the table is sorted by both, and the
      // user has no way to tell which one actually ordered the rows.
      const state = make();
      state.toggleSort('surname');

      expect(state.sortDirectionFor('surname')).toBe('ascending');
      expect(state.sortDirectionFor('forename')).toBe('none');
    });

    it('moves the direction when another column is sorted', () => {
      const state = make();
      state.toggleSort('surname');
      state.toggleSort('forename');

      expect(state.sortDirectionFor('surname')).toBe('none');
      expect(state.sortDirectionFor('forename')).toBe('ascending');
    });
  });

  describe('sorting is two-state (ADR-0006)', () => {
    it('sorts a new column ascending', () => {
      expect(make().toggleSort('surname')).toBe('ascending');
    });

    it('flips the already-sorted column', () => {
      const state = make();
      state.toggleSort('surname');
      expect(state.toggleSort('surname')).toBe('descending');
    });

    it('never cycles back to unsorted', () => {
      // A third press that returns to "no sort" makes the control's next
      // effect unpredictable from its current label.
      const state = make();
      state.toggleSort('surname');
      state.toggleSort('surname');

      expect(state.toggleSort('surname')).toBe('ascending');
      expect(state.sortDirectionFor('surname')).not.toBe('none');
    });

    it('restarts at ascending when moving to a different column', () => {
      const state = make();
      state.toggleSort('surname');
      state.toggleSort('surname');

      expect(state.toggleSort('forename')).toBe('ascending');
    });

    it('accepts an initial sort without treating it as a user action', () => {
      const state = make();
      state.setInitialSort('surname', 'descending');
      expect(state.sortDirectionFor('surname')).toBe('descending');
    });
  });

  describe('the sort is announced in words (SC 4.1.3)', () => {
    it('names the column and the direction', () => {
      // aria-sort is a property of the header, read when the user navigates
      // back to it — not an event they are told about.
      const state = make();
      state.toggleSort('surname');
      expect(state.sortAnnouncement('Surname')).toBe('Sorted by Surname, ascending');
    });

    it('reports the flipped direction', () => {
      const state = make();
      state.toggleSort('surname');
      state.toggleSort('surname');
      expect(state.sortAnnouncement('Surname')).toBe('Sorted by Surname, descending');
    });
  });

  describe('row selection', () => {
    it('starts with nothing selected', () => {
      expect(make().selectedCount()).toBe(0);
    });

    it('toggles a row and reports the new state', () => {
      const state = make();
      expect(state.toggleRow('r1')).toBe(true);
      expect(state.isSelected('r1')).toBe(true);
      expect(state.toggleRow('r1')).toBe(false);
      expect(state.isSelected('r1')).toBe(false);
    });

    it('leaves other rows alone', () => {
      const state = make();
      state.toggleRow('r1');
      expect(state.isSelected('r2')).toBe(false);
    });
  });

  describe('select-all is tri-state', () => {
    it('reports neither all nor some when empty', () => {
      const state = make();
      expect(state.allSelected(ROWS)).toBe(false);
      expect(state.someSelected(ROWS)).toBe(false);
    });

    it('reports SOME when a subset is selected', () => {
      // A box showing "checked" while three of ten rows are selected tells the
      // user something untrue, and a bulk action on that belief is destructive.
      const state = make();
      state.toggleRow('r1');
      expect(state.someSelected(ROWS)).toBe(true);
      expect(state.allSelected(ROWS)).toBe(false);
    });

    it('reports ALL and not SOME when every row is selected', () => {
      const state = make();
      ROWS.forEach((r) => state.toggleRow(r));
      expect(state.allSelected(ROWS)).toBe(true);
      expect(state.someSelected(ROWS)).toBe(false);
    });

    it('is not "all selected" for an empty table', () => {
      // Otherwise an empty table shows a ticked select-all box.
      expect(make().allSelected([])).toBe(false);
    });

    it('selects every row, then clears them', () => {
      const state = make();
      expect(state.toggleAll(ROWS)).toBe(true);
      expect(state.selectedCount()).toBe(3);
      expect(state.toggleAll(ROWS)).toBe(false);
      expect(state.selectedCount()).toBe(0);
    });

    it('completes a partial selection rather than clearing it', () => {
      const state = make();
      state.toggleRow('r1');
      state.toggleAll(ROWS);
      expect(state.selectedCount()).toBe(3);
    });
  });

  describe('selection changes are announced with a COUNT (SC 4.1.3)', () => {
    it('reports how many rows of how many', () => {
      // "Selected" alone leaves the user to work out how many rows they just
      // acted on, which is exactly what matters for a bulk action.
      const state = make();
      state.toggleAll(ROWS);
      expect(state.selectionAnnouncement(3)).toBe('3 of 3 rows selected');
    });

    it('says so plainly when the selection is emptied', () => {
      const state = make();
      state.toggleAll(ROWS);
      state.toggleAll(ROWS);
      expect(state.selectionAnnouncement(3)).toBe('Selection cleared');
    });
  });
});
