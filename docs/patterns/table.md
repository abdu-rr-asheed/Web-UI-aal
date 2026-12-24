# Data Table — accessibility specification

**Component:** `@aal/components/table` · **Status:** static mode implemented, awaiting manual screen-reader verification
**PRD reference:** §9.8 · **APG pattern:** [Table](https://www.w3.org/WAI/ARIA/apg/patterns/table/)
**Decision record:** [ADR-0006](../decisions/ADR-0006-native-table-not-css-grid.md)
**Last updated:** 2026-12-14

---

## Mode

This component ships **static mode** only. Grid mode (`role="grid"`, cell-by-cell
arrow navigation, one tab stop) is a separate increment, documented as future
work in ADR-0006. The component states which mode it is in because the two have
completely different keyboard contracts and a consumer must not have to guess.

## Element and role

| Aspect              | Specification                                                                                                                                                                               |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Element**         | Native `<table>` with `<caption>`, `<thead>`, `<tbody>`, `<th scope="col">`, `<th scope="row">`.                                                                                            |
| **Role**            | Native mapping, restated explicitly on every element — `table`, `rowgroup`, `row`, `columnheader`, `rowheader`, `cell`. Not required to survive the stacked layout; see "Reflow" and D-010. |
| **Accessible name** | The `<caption>`. A heading above the table looks identical and names nothing.                                                                                                               |
| **Description**     | `summary` renders inside the caption and is referenced by `aria-describedby`.                                                                                                               |
| **What it is NOT**  | Not a CSS-grid or Flexbox layout of `<div>`s. ADR-0006 — this is the defining decision of the component.                                                                                    |

## Accessible name

- **The table** is named by its `<caption>`.
- **Each column** is named by its `<th scope="col">` text.
- **Each row** is identified by the column marked `rowHeader: true`, rendered
  as `<th scope="row">`.
- **Each selection checkbox** is named "Select row: {row header value}" —
  never "Select row 4". A row number is meaningless out of context and changes
  the moment the table is sorted, so the control's name would change without
  the row it acts on changing at all.
- **The select-all checkbox** is named "Select all rows".

## Keyboard interaction

**Static mode binds no keys.** Native table navigation belongs to the browser
and the screen reader, and the commands users already know are better than
anything this component could invent.

| Key                          | Result                                                       | Implemented by                          |
| ---------------------------- | ------------------------------------------------------------ | --------------------------------------- |
| `Tab`                        | Moves to the next sort button or checkbox, in document order | The platform                            |
| `Enter` / `Space`            | Activates the focused sort button or checkbox                | The native `<button>` / `<input>`       |
| Screen-reader table commands | Move by cell, row and column; announce headers               | The screen reader, via native semantics |
| Arrow keys                   | **Nothing.** Deliberately not intercepted.                   | —                                       |

The table is **not** a single tab stop — the opposite of `AalTabs`. Every
control inside a static table is an ordinary control in the document's tab
order, because they are independent actions rather than settings of one widget.

## Sorting

| Aspect               | Specification                                                                                                                                                        |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Control**          | A `<button>` **inside** the `<th>`. Never a click handler on the `<th>` itself — that would give one element both roles and take it out of the table's header model. |
| **State**            | `aria-sort` on the `<th>`: `ascending`, `descending`, or `none`. Only the sorted column reports a direction.                                                         |
| **Cycle**            | Two-state. A new column starts ascending; the sorted column flips. No return to unsorted (ADR-0006).                                                                 |
| **Announcement**     | Polite, in words: "Sorted by Team, ascending". `aria-sort` is a property read when the user navigates back to the header, not an event they are told about.          |
| **Not colour alone** | Direction is carried by `aria-sort`, by the announcement, and by an arrow glyph. The glyph is `aria-hidden` (AR-13).                                                 |
| **Blank values**     | Always sort last, in both directions. A user asking for A–Z wants to see the names, not three blank rows first.                                                      |

## Selection

| Aspect           | Specification                                                                                                                                                                                                              |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Control**      | A real `<input type="checkbox">`, via `AalCheckbox`.                                                                                                                                                                       |
| **Name**         | "Select row: {identifying cell}".                                                                                                                                                                                          |
| **Select-all**   | Tri-state. `aria-checked="mixed"` when some but not all rows are selected — a box showing "checked" while three of ten rows are selected tells the user something untrue, and a bulk action on that belief is destructive. |
| **Announcement** | Polite, with a count: "3 of 4 rows selected", or "Selection cleared".                                                                                                                                                      |

## Reflow at 320px (AR-17 / SC 1.4.10)

Below 40em the table stacks into one block per row, with each column heading
repeated beside its value.

**The rule that did not hold.** Responsive-table guidance widely states that
`display: block` removes the native table role mapping, so the stacked layout
must restore every role by hand. This component was built on that rule, and the
rule was then measured against Chromium's real accessibility tree: `table`,
`row`, `columnheader`, `rowheader` and `cell` are **identical with and without
the explicit roles, at both widths** ([D-010](../reports/engine-divergences.md)).

The roles are kept — they do expose two `rowgroup`s where the native mapping
exposes one, and the measurement was only possible in Chromium, since CDP is
Chromium-only and Playwright reports its own ARIA computation in the other two
engines. But they are not what preserves the stacked table, and this document
no longer says they are.

**The repeated heading is `aria-hidden`.** The accessibility tree still carries
the header-to-cell association, so announcing it again would read every heading
twice. The repetition exists for the **sighted** user, who loses the column
alignment that was carrying that association on a wide screen.

**The scroll container is focusable only while it overflows.** A pointer user
can drag a scroll area; a keyboard user cannot reach it at all unless it is
focusable (SC 2.1.1). Making it a permanent tab stop would add a press before
every table on the page, including the ones that fit — so it is measured after
render, not assumed.

## Empty, loading and error states

| State           | Behaviour                                                                                                                                                                                  |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Empty**       | The table, its caption and its headers all remain. A cell spanning the table explains why it is empty, and the `role="status"` region announces it.                                        |
| **Loading**     | `aria-busy="true"` on the table. The table is **never removed** — taking the structure out from under a screen-reader user mid-read is worse than leaving stale rows visible for a moment. |
| **Live region** | Rendered always, with only its contents changing. A region added to the DOM at the same moment as its text is frequently never announced.                                                  |

## Success criteria covered

1.3.1 · 1.3.2 · 1.4.1 · 1.4.10 · 1.4.11 · 2.1.1 · 2.4.3 · 2.4.6 · 2.4.7 · 2.5.8 · 4.1.2 · 4.1.3

## Verification

| Check                                              | Where                                        | Status                                                                                              |
| -------------------------------------------------- | -------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Roles, scope and names by `getByRole`              | `libs/components/table/src/table.spec.ts`    | PASS                                                                                                |
| Sort state machine, blanks-last comparator         | `libs/primitives/table/src/table.spec.ts`    | PASS                                                                                                |
| Select-all tri-state                               | primitive + component                        | PASS                                                                                                |
| Repeated heading excluded from the accessible name | component spec                               | PASS                                                                                                |
| axe — 7 documented states                          | component spec                               | PASS                                                                                                |
| Computed accessibility tree                        | `e2e/keyboard/table.spec.ts`                 | PASS (Chromium) — Firefox and WebKit not installed on this machine                                  |
| Tree still reports a table at 320px                | `e2e/a11y/reflow.spec.ts`                    | PASS (Chromium)                                                                                     |
| Contrast, all themes                               | `tools/contrast-validator`                   | PASS — 120/120 across 3 themes                                                                      |
| forced-colors                                      | `e2e/forced-colors/navigation.spec.ts`       | PASS (Chromium) — sort indicator, selected-row outline, focus ring                                  |
| Grid mode                                          | —                                            | **OUT OF SCOPE** — separate increment (ADR-0006)                                                    |
| RTL                                                | —                                            | **NOT YET RUN**                                                                                     |
| SSR render + hydration                             | —                                            | **NOT YET RUN**                                                                                     |
| Target size at 320px (SC 2.5.8)                    | `e2e/a11y/reflow.spec.ts`                    | PASS — **after a fix**; the stacked layout originally clipped the sort buttons to 1px               |
| Text-spacing override, 200% zoom                   | —                                            | **NOT YET RUN**                                                                                     |
| Storybook page                                     | `libs/components/table/src/table.stories.ts` | PASS — one story per documented state, so addon-a11y audits each                                    |
| Bundle budget                                      | `tools/bundle-budget`                        | PASS — 4.2 KB of the 6 KB NFR-02 limit, minified + gzipped, with `@aal/*` and `@angular/*` external |
| NVDA + Firefox                                     | —                                            | **NOT YET RUN**                                                                                     |
| VoiceOver + Safari                                 | —                                            | **NOT YET RUN** — no macOS device available                                                         |

Open rows are listed rather than omitted because PRD §18.2 requires reporting
what is actually true. This component is **not** Definition-of-Done complete.
