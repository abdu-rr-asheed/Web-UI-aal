import { Injectable, Signal, computed, inject, signal } from '@angular/core';
import { AriaIdService } from '@aal/a11y-core';

/** Values `aria-sort` may take. Maps 1:1 onto the attribute. */
export type AalSortDirection = 'ascending' | 'descending' | 'none';

/** A sortable value. Anything else is compared by its string form. */
export type AalCellValue = string | number | boolean | null | undefined;

/**
 * Compare two cell values for sorting.
 *
 * Exported rather than kept private because the styled layer does the actual
 * reordering — the primitive owns *which column is sorted and how that is
 * announced*, which is the accessibility-bearing part, while the row order is
 * ordinary data handling. Keeping the comparator here anyway means the rules
 * for mixed types and blanks cannot drift between callers.
 *
 * Empty values always sort LAST regardless of direction. A column of names
 * with three blanks should not open with three blank rows when the user asks
 * for A–Z: the user asked to see the names, and burying the blanks is what
 * they meant. This is a deliberate asymmetry, not an oversight.
 */
export function compareCellValues(a: AalCellValue, b: AalCellValue): number {
  const blanks = compareBlanks(a, b);
  if (blanks !== null) return blanks;

  if (typeof a === 'number' && typeof b === 'number') return a - b;

  // localeCompare with numeric collation, so "Item 10" follows "Item 9"
  // rather than preceding it — the order a reader expects.
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
}

const isBlank = (v: AalCellValue): boolean => v === null || v === undefined || v === '';

/**
 * Order two values when either is blank, or `null` when neither is.
 *
 * Split out so `compareCellValues` reads as "blanks, then numbers, then text"
 * rather than as a chain of guards. Splitting it was forced by the complexity
 * limit, and the limit was right: the blank rule is the surprising part of
 * this comparator and it deserves to be named.
 */
function compareBlanks(a: AalCellValue, b: AalCellValue): number | null {
  const aBlank = isBlank(a);
  const bBlank = isBlank(b);

  if (aBlank && bBlank) return 0;
  if (aBlank) return 1;
  if (bBlank) return -1;
  return null;
}

/**
 * Data table state (PRD §9.8, APG Table).
 *
 * A plain injectable holding no DOM, matching `AalTabsState` and
 * `AalListboxState`. What lives here is the part with accessibility
 * consequences:
 *
 *   - **which column is sorted, and in which direction**, because that is
 *     `aria-sort` and `aria-sort` must appear on exactly one header;
 *   - **the words used to announce a sort**, because a sort that changes the
 *     table silently is invisible to a screen-reader user;
 *   - **which rows are selected**, and the tri-state of the select-all box.
 *
 * Row ordering itself is done by the styled layer using `compareCellValues`.
 *
 * ## Why sorting is two-state, not three
 *
 * Clicking an unsorted column sorts ascending; clicking the sorted column
 * flips direction. There is no cycle back to "unsorted".
 *
 * A third state is only meaningful when the table's original order carries
 * information — relevance ranking, a hand-curated sequence — and in that case
 * returning to it is a distinct action that deserves its own control, not a
 * third press that users discover by accident. More importantly, a tri-state
 * cycle makes the control's next effect unpredictable from its current label,
 * which is a real cost for anyone operating it by keyboard or screen reader.
 * Recorded in ADR-0006 alongside the markup decision.
 */
@Injectable()
export class AalTableState {
  private readonly ids = inject(AriaIdService);

  readonly tableId = this.ids.next('aal-table');
  readonly captionId = this.ids.next('aal-table-caption');
  readonly statusId = this.ids.next('aal-table-status');

  private readonly sortColumnState = signal<string | null>(null);
  private readonly sortDirectionState = signal<Exclude<AalSortDirection, 'none'>>('ascending');
  private readonly selectionState = signal<ReadonlySet<string>>(new Set());

  readonly sortColumn: Signal<string | null> = this.sortColumnState.asReadonly();
  readonly selection: Signal<ReadonlySet<string>> = this.selectionState.asReadonly();

  readonly selectedCount = computed(() => this.selectionState().size);

  headerId(columnId: string): string {
    return `${this.tableId}-col-${columnId}`;
  }

  /**
   * The value for this column's `aria-sort`.
   *
   * Every unsorted column reports `none`, and only the sorted one reports a
   * direction. Putting `aria-sort="none"` on every header is harmless;
   * putting a *direction* on more than one is not, because it claims the table
   * is sorted by several columns at once and the user has no way to tell which
   * one actually ordered the rows.
   */
  sortDirectionFor(columnId: string): AalSortDirection {
    return this.sortColumnState() === columnId ? this.sortDirectionState() : 'none';
  }

  /** Set the initial sort without treating it as a user action. */
  setInitialSort(columnId: string | null, direction: Exclude<AalSortDirection, 'none'> = 'ascending'): void {
    this.sortColumnState.set(columnId);
    this.sortDirectionState.set(direction);
  }

  /**
   * Sort by `columnId`. Returns the resulting direction so the caller can
   * announce it without re-reading state.
   *
   * A new column starts ascending; the already-sorted column flips.
   */
  toggleSort(columnId: string): Exclude<AalSortDirection, 'none'> {
    if (this.sortColumnState() === columnId) {
      this.sortDirectionState.update((d) => (d === 'ascending' ? 'descending' : 'ascending'));
    } else {
      this.sortColumnState.set(columnId);
      this.sortDirectionState.set('ascending');
    }
    return this.sortDirectionState();
  }

  /**
   * What to announce after a sort.
   *
   * Spelled out in words — "Sorted by Surname, ascending" — rather than left
   * to the arrow icon. The icon tells a sighted user what happened; without
   * this, a screen-reader user presses the button and the table silently
   * reorders beneath a virtual cursor that does not move. `aria-sort` alone
   * does not help: it is a property of the header, read when the user
   * navigates back to it, not an event they are told about.
   */
  sortAnnouncement(columnHeader: string): string {
    const direction = this.sortDirectionState() === 'ascending' ? 'ascending' : 'descending';
    return `Sorted by ${columnHeader}, ${direction}`;
  }

  // --- Selection -----------------------------------------------------------

  isSelected(key: string): boolean {
    return this.selectionState().has(key);
  }

  toggleRow(key: string): boolean {
    const next = new Set(this.selectionState());
    const willSelect = !next.has(key);
    if (willSelect) next.add(key);
    else next.delete(key);
    this.selectionState.set(next);
    return willSelect;
  }

  setSelection(keys: readonly string[]): void {
    this.selectionState.set(new Set(keys));
  }

  /** True only when every row currently shown is selected. */
  allSelected(keys: readonly string[]): boolean {
    return keys.length > 0 && keys.every((k) => this.selectionState().has(k));
  }

  /**
   * Some but not all — the select-all box's `indeterminate` state.
   *
   * A checkbox that shows "checked" while only three of ten rows are selected
   * is telling the user something untrue, and a bulk action taken on that
   * belief is destructive. The indeterminate state exists for exactly this.
   */
  someSelected(keys: readonly string[]): boolean {
    const selected = keys.filter((k) => this.selectionState().has(k)).length;
    return selected > 0 && selected < keys.length;
  }

  /** Select or clear every row currently shown. Returns the new state. */
  toggleAll(keys: readonly string[]): boolean {
    const selectAll = !this.allSelected(keys);
    const next = new Set(this.selectionState());

    for (const key of keys) {
      if (selectAll) next.add(key);
      else next.delete(key);
    }

    this.selectionState.set(next);
    return selectAll;
  }

  /**
   * What to announce after a bulk selection change.
   *
   * The count is the information. "Selected" on its own leaves the user to
   * work out how many rows they just acted on, and a bulk action is precisely
   * where that matters.
   */
  selectionAnnouncement(total: number): string {
    const count = this.selectedCount();
    if (count === 0) return 'Selection cleared';
    return `${count} of ${total} rows selected`;
  }
}
