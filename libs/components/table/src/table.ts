import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { AalLiveAnnouncer } from '@aal/a11y-core';
import { AalTableState, compareCellValues } from '@aal/primitives/table';
import type { AalCellValue } from '@aal/primitives/table';
// Through the package path, not a relative one: a relative import would pull
// another entry point's sources across this one's rootDir (TS6059). ng-packagr
// resolves secondary entry points internally and orders the builds.
import { AalCheckbox } from '@aal/components/choice';

export interface AalTableColumn<T> {
  readonly id: string;
  /** Column heading. Also the word used in the sort announcement. */
  readonly header: string;
  readonly value: (row: T) => AalCellValue;
  readonly sortable?: boolean;
  /**
   * Marks the column that IDENTIFIES the row. Rendered as `<th scope="row">`
   * and used to name that row's selection checkbox. Set it on exactly one
   * column — a table whose rows have no identifying cell is a table a screen
   * reader cannot describe a row of.
   */
  readonly rowHeader?: boolean;
  /** Right-aligns the column. Presentation only; changes no semantics. */
  readonly numeric?: boolean;
}

/**
 * Data table — static mode (PRD §9.8, APG Table).
 *
 * ## Native `<table>`, not CSS grid (ADR-0006)
 *
 * `<table>`, `<caption>`, `<th scope>` and friends carry an entire navigation
 * model that assistive technology implements and nothing else reproduces: move
 * by cell, move by row, announce the column and row headers for the current
 * cell, report the table's dimensions, list the tables on the page. A CSS-grid
 * layout of `<div>`s looks identical and offers a screen-reader user a flat
 * run of text. The whole point of this component is that the semantics come
 * free; a grid layout would mean reimplementing them in ARIA and getting the
 * tree right by hand, every time.
 *
 * ## Static mode
 *
 * No keyboard interception at all. Native table navigation belongs to the
 * browser and the screen reader, and the shortcuts users already know are
 * better than anything this component could bind. The only focusable things in
 * the table are the sort buttons and the selection checkboxes, which are real
 * controls in the normal tab order.
 *
 * Grid mode — `role="grid"`, cell-by-cell arrow navigation, a single tab stop
 * — is a separate increment and deliberately not here. It is only correct when
 * cells are themselves interactive, and applying it to a table of text takes
 * away the native navigation above in exchange for nothing.
 *
 * ## Reflow at 320px (AR-17 / SC 1.4.10)
 *
 * The table stacks into one block per row with the column heading repeated
 * beside every value. The repeated label is `aria-hidden`, because the
 * accessibility tree already has the header-to-cell association and does not
 * need it twice — the repetition exists for the SIGHTED user, who loses the
 * column alignment that was carrying that association on a wide screen.
 *
 * The stacking is done with `display: block`. The explicit `role` attributes
 * throughout the markup were added on the widely-repeated rule that this
 * removes the native table mapping — a rule that **did not reproduce** when
 * measured against Chromium's real accessibility tree (D-010): table, row,
 * cell, columnheader and rowheader are identical with and without them, at
 * both widths. They are kept because they do change one thing (they expose two
 * rowgroups where the native mapping exposes one) and because the measurement
 * was only possible in one engine. `e2e/a11y/reflow.spec.ts` guards the
 * property as a regression check, not as proof the roles are doing the work.
 */
@Component({
  selector: 'aal-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [AalTableState],
  imports: [AalCheckbox],
  styleUrl: './table.css',
  template: `
    <!--
      The scroll container is a focusable, labelled region ONLY while it
      actually overflows (SC 2.1.1). A pointer user can drag a scroll area; a
      keyboard user cannot reach it at all unless it is focusable. Making it a
      permanent tab stop would instead add a press before every table on the
      page, including the ones that fit — so it is measured, not assumed.
    -->
    <div
      #scroller
      class="aal-table__scroller"
      [attr.tabindex]="scrollable() ? 0 : null"
      [attr.role]="scrollable() ? 'region' : null"
      [attr.aria-labelledby]="scrollable() ? state.captionId : null"
    >
      <table
        class="aal-table"
        role="table"
        [attr.id]="state.tableId"
        [attr.aria-describedby]="summary() ? state.statusId : null"
        [attr.aria-busy]="loading() ? 'true' : null"
      >
        <caption class="aal-table__caption" [attr.id]="state.captionId">
          {{ caption() }}
          @if (summary()) {
            <span class="aal-table__summary">{{ summary() }}</span>
          }
        </caption>

        <thead role="rowgroup">
          <tr role="row">
            @if (selectable()) {
              <th role="columnheader" scope="col" class="aal-table__select-cell">
                <aal-checkbox
                  [checked]="allSelected()"
                  [indeterminate]="someSelected()"
                  (checkedChange)="onToggleAll()"
                >
                  <span class="aal-visually-hidden">Select all rows</span>
                </aal-checkbox>
              </th>
            }

            @for (column of columns(); track column.id) {
              <th
                role="columnheader"
                scope="col"
                [attr.id]="state.headerId(column.id)"
                [class.aal-table__cell--numeric]="column.numeric"
                [attr.aria-sort]="column.sortable ? state.sortDirectionFor(column.id) : null"
              >
                @if (column.sortable) {
                  <!--
                    A real button INSIDE the th, never a click handler on the th
                    itself. The header must stay a header: making it the control
                    would give one element both roles and take it out of the
                    table's header model.
                  -->
                  <button type="button" class="aal-table__sort" (click)="onSort(column)">
                    {{ column.header }}
                    <!--
                      Direction is conveyed by the arrow AND by aria-sort AND by
                      the announcement (AR-13). The arrow alone is colour-free
                      but still purely visual.
                    -->
                    <span class="aal-table__sort-icon" aria-hidden="true">{{
                      sortIcon(column.id)
                    }}</span>
                  </button>
                } @else {
                  {{ column.header }}
                }
              </th>
            }
          </tr>
        </thead>

        <tbody role="rowgroup">
          @for (row of sortedRows(); track rowKey()(row)) {
            <tr role="row" [class.aal-table__row--selected]="state.isSelected(rowKey()(row))">
              @if (selectable()) {
                <td role="cell" class="aal-table__select-cell">
                  <aal-checkbox
                    [checked]="state.isSelected(rowKey()(row))"
                    (checkedChange)="onToggleRow(row)"
                  >
                    <!--
                      "Select row: Jane Doe", never "Select row 4". A row number
                      is meaningless out of context and changes the moment the
                      table is sorted — so the name of the control would change
                      without the row it acts on changing at all.
                    -->
                    <span class="aal-visually-hidden">Select row: {{ rowLabel(row) }}</span>
                  </aal-checkbox>
                </td>
              }

              @for (column of columns(); track column.id) {
                @if (column.rowHeader) {
                  <th
                    role="rowheader"
                    scope="row"
                    [class.aal-table__cell--numeric]="column.numeric"
                  >
                    <span class="aal-table__stacked-label" aria-hidden="true">{{ column.header }}</span>
                    <span class="aal-table__cell-value">{{ column.value(row) }}</span>
                  </th>
                } @else {
                  <td role="cell" [class.aal-table__cell--numeric]="column.numeric">
                    <!--
                      Repeated heading for the stacked layout. aria-hidden: the
                      tree already associates this cell with its column header,
                      and reading it again would announce every heading twice.
                    -->
                    <span class="aal-table__stacked-label" aria-hidden="true">{{ column.header }}</span>
                    <span class="aal-table__cell-value">{{ column.value(row) }}</span>
                  </td>
                }
              }
            </tr>
          } @empty {
            <tr role="row">
              <td role="cell" class="aal-table__empty" [attr.colspan]="columnCount()">
                {{ emptyMessage() }}
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>

    <!--
      Rendered ALWAYS, with only its contents changing. A live region added to
      the DOM at the same moment as its text is frequently never announced,
      because the screen reader was not yet observing the node — the single most
      common live-region failure, and the same reason AalAlert does this.
    -->
    <div class="aal-visually-hidden" role="status" aria-live="polite" [attr.id]="state.statusId">
      {{ status() }}
    </div>
  `,
})
export class AalTable<T> {
  protected readonly state = inject(AalTableState);
  private readonly announcer = inject(AalLiveAnnouncer);
  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>('scroller');

  /** The table's accessible name. Rendered as a real `<caption>`. */
  readonly caption = input.required<string>();

  readonly columns = input.required<readonly AalTableColumn<T>[]>();
  readonly rows = input.required<readonly T[]>();

  /** Stable identity per row. Used for selection and for `@for` tracking. */
  readonly rowKey = input.required<(row: T) => string>();

  /** Optional longer description, surfaced in the caption and as a description. */
  readonly summary = input('');

  readonly selectable = input(false, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });
  readonly emptyMessage = input('No rows to show');

  readonly selectionChange = output<readonly string[]>();
  readonly sortChange = output<{ columnId: string; direction: 'ascending' | 'descending' }>();

  protected readonly scrollable = signal(false);
  private readonly statusText = signal('');

  protected readonly status = computed(() => {
    if (this.loading()) return 'Loading rows';
    return this.statusText();
  });

  protected readonly columnCount = computed(() => this.columns().length + (this.selectable() ? 1 : 0));

  private readonly keys = computed(() => this.rows().map((row) => this.rowKey()(row)));

  protected readonly allSelected = computed(() => this.state.allSelected(this.keys()));
  protected readonly someSelected = computed(() => this.state.someSelected(this.keys()));

  /**
   * Rows in display order.
   *
   * Sorting happens here rather than in the primitive because row order is
   * ordinary data handling; what the primitive owns is which column is sorted,
   * what `aria-sort` therefore says, and how the change is announced — the
   * parts with accessibility consequences. The comparator itself still comes
   * from the primitive so its rules cannot drift.
   */
  protected readonly sortedRows = computed(() => {
    const columnId = this.state.sortColumn();
    if (!columnId) return this.rows();

    const column = this.columns().find((c) => c.id === columnId);
    if (!column) return this.rows();

    const direction = this.state.sortDirectionFor(columnId) === 'descending' ? -1 : 1;

    // Copy before sorting: the input array belongs to the consumer, and
    // reordering it underneath them is a side effect they did not ask for.
    return [...this.rows()].sort((a, b) => direction * compareCellValues(column.value(a), column.value(b)));
  });

  constructor() {
    /**
     * Whether the table overflows, re-measured after every render.
     *
     * Reading layout, so it cannot be an ordinary effect, and it must not run
     * during SSR — `afterRenderEffect` gives both.
     */
    afterRenderEffect(() => {
      this.rows();
      this.columns();

      const el = this.scroller().nativeElement;
      this.scrollable.set(el.scrollWidth > el.clientWidth + 1);
    });

    // A table that empties while the user is reading it has changed under
    // them; saying nothing leaves a screen-reader user on a row that no
    // longer exists.
    effect(() => {
      if (this.rows().length === 0 && !this.loading()) this.statusText.set(this.emptyMessage());
    });
  }

  /** Value of the row-identifying column, for the selection checkbox name. */
  protected rowLabel(row: T): string {
    const column = this.columns().find((c) => c.rowHeader) ?? this.columns()[0];
    return column ? String(column.value(row) ?? '') : '';
  }

  protected sortIcon(columnId: string): string {
    const direction = this.state.sortDirectionFor(columnId);
    if (direction === 'ascending') return '▲';
    if (direction === 'descending') return '▼';
    return '↕';
  }

  protected onSort(column: AalTableColumn<T>): void {
    const direction = this.state.toggleSort(column.id);

    // Announced politely: the user asked for this, so interrupting them with
    // it would be rude, but saying nothing leaves the table silently reordered
    // beneath a virtual cursor that has not moved.
    this.announcer.polite(this.state.sortAnnouncement(column.header));
    this.sortChange.emit({ columnId: column.id, direction });
  }

  protected onToggleRow(row: T): void {
    this.state.toggleRow(this.rowKey()(row));
    this.statusText.set(this.state.selectionAnnouncement(this.rows().length));
    this.selectionChange.emit([...this.state.selection()]);
  }

  protected onToggleAll(): void {
    this.state.toggleAll(this.keys());
    this.announcer.polite(this.state.selectionAnnouncement(this.rows().length));
    this.selectionChange.emit([...this.state.selection()]);
  }
}
