# ADR-0006 — Native `<table>` semantics rather than CSS-grid layout for Data Table

**Status:** Accepted
**Date:** 2026-12-14
**PRD reference:** §9.8, Appendix D
**Supersedes / superseded by:** —

---

## Context

A data table has to do two things that pull against each other: present rows
and columns in a readable grid, and reflow onto a 320 px screen without
two-dimensional scrolling (SC 1.4.10 / AR-17).

CSS Grid and Flexbox solve the second problem far more easily than `<table>`
does. A grid of `<div>`s reflows with a single `grid-template-columns` change;
a real `<table>` resists every layout instruction you give it, because its
display model predates the ones you want to use. That is why responsive table
components are so often built out of `<div>`s, and why the resulting markup
looks indistinguishable from the real thing on screen.

The component also needs sorting and row selection, both of which introduce
their own choices about what the user is told.

## Decision

**`AalTable` renders a native `<table>` with `<caption>`, `<thead>`, `<tbody>`,
`<th scope="col">` and `<th scope="row">`. CSS-grid and Flexbox layouts that
replace those elements are rejected.**

Three decisions follow from it and are recorded here rather than separately:

1. The stacked 320 px layout uses `display: block` **and restores every ARIA
   role explicitly**.
2. Sorting is **two-state** (ascending ↔ descending), never a three-way cycle
   back to unsorted.
3. **Static mode only** in this increment. `role="grid"` and cell-by-cell
   arrow navigation are a separate component mode, not a default.

## Rationale

### What native table semantics actually buy

`<table>` is not markup that looks like a grid; it is a declared data structure
that assistive technology implements a whole navigation model on top of:

| Capability | Provided by |
|---|---|
| Move by cell, by row, by column | Native table semantics |
| "What column am I in?" — the header announced with the cell | `<th scope>` |
| "What row am I in?" — the identifying cell announced | `<th scope="row">` |
| Table dimensions announced on entry ("table, 4 columns, 12 rows") | Native |
| List the tables on this page, and jump to one | Native |
| The table's name | `<caption>` |

None of that is styling. A `<div>` grid offers a screen-reader user a flat run
of text with no structure to navigate and no way to tell which heading a value
belongs to — and it looks completely correct in a screenshot, which is why the
defect survives review so reliably.

Reproducing the list above in ARIA means `role="table"`, `role="row"`,
`role="columnheader"`, `role="rowheader"`, `role="cell"`, plus
`aria-rowcount`/`aria-colcount` for anything virtualised, applied correctly on
every element, forever. That is the work the native element already did.

### The stacked layout, and an assumption that did not survive measurement

This component was built on the widely-repeated rule that `display: block` on
table elements removes the native role mapping — so a stacked table would be a
flat run of text to a screen reader unless every role were restored by hand.
That rule was written into this ADR, the component, its stylesheet and its
pattern document **before anyone measured it**.

It was then measured, against Chromium's real accessibility tree via CDP
(`Accessibility.getFullAXTree`), with and without the explicit roles, at both
widths. **`table`, `row`, `columnheader`, `rowheader` and `cell` were identical
in all four conditions.** Stacking changed nothing. The full data is in
[D-010](../reports/engine-divergences.md).

The explicit roles are nonetheless kept, for a narrower and honestly smaller
reason than the one they were added for:

- Removing them **would** change the exposed tree — they produce two
  `rowgroup`s where the native mapping exposes one — so they are not the no-op
  they were assumed to be either.
- The measurement was possible in **one engine only**. CDP is Chromium-only,
  and Playwright's `getByRole` reports its own ARIA computation rather than
  Firefox's or WebKit's tree, so this question cannot currently be answered for
  the other two engines at all.

What this decision does *not* claim any more is that the roles rescue the
stacked layout. They do not, in the one engine where it can be checked.

`e2e/a11y/reflow.spec.ts` still asserts the computed tree reports a table at
320 px — now as a regression guard on a property that currently holds, rather
than as proof that the workaround is doing something.

### Sorting is two-state

Clicking an unsorted column sorts ascending; clicking the sorted column flips.
There is no third press returning to the original order.

A tri-state cycle is only meaningful when the unsorted order carries
information — a relevance ranking, a curated sequence — and even then,
restoring it is a distinct action that deserves its own control rather than a
third press users find by accident. The cost of the cycle is that the control's
next effect is not predictable from its current state, which is a real burden
for anyone operating it without being able to see the whole table at once.

The sort is announced politely in words — "Sorted by Team, ascending" — because
`aria-sort` is a *property of the header*, read when the user navigates back to
it, not an event they are notified of. Without the announcement the table
silently reorders beneath a virtual cursor that has not moved.

### Static mode only

`role="grid"` replaces the browser's table navigation with a single tab stop
and arrow-key cell movement. That is correct when cells contain interactive
content and the user needs to reach it efficiently. Applied to a table of text
it takes away navigation the user already knows and offers nothing in return.

Grid mode is a separate increment, and if the schedule runs short it is the
thing to cut — which is what the build plan already says.

## Consequences

### Accepted

- **Layout is harder.** `border-collapse`, column sizing and the stacked
  breakpoint all take more CSS than a grid would.
- **Explicit roles throughout the markup**, kept on the narrow grounds in
  D-010 rather than the dramatic ones first written here. Anyone reading them
  as obviously necessary is reading the folk rule, not the measurement.
- **Selection checkboxes are named by the row's identifying cell** — "Select
  row: Platform", never "Select row 4". A row number is meaningless out of
  context and changes the moment the table is sorted, so the control's name
  would change without the row it acts on changing at all.

### Enforced

- `libs/components/table/src/table.spec.ts` asserts every role by
  `getByRole`, including `rowheader`, and asserts the `scope` attributes.
- `e2e/keyboard/table.spec.ts` asserts the same against the **computed
  accessibility tree** in Chromium, Firefox and WebKit.
- `e2e/a11y/reflow.spec.ts` asserts the tree still reports a table at 320 px.
- The repeated column heading used by the stacked layout is `aria-hidden`, and
  a test asserts it does not reach the accessible name — the tree already has
  the association, so announcing it again would read every heading twice.

### Rejected alternatives

| Alternative | Why not |
|---|---|
| CSS-grid layout with ARIA table roles | Reimplements by hand what the native element provides, and must be kept correct on every element forever. The grid is chosen for layout convenience and paid for in semantics. |
| Native table with a horizontal scroller instead of stacking | Permitted by SC 1.4.10 only if the scroll container is reachable and labelled. AAL does make the scroller focusable when it overflows, but stacking is better at 320 px: a scroller hides most of the table behind a gesture. |
| `::before { content: attr(data-label) }` for the repeated heading | Generated content's treatment in the accessibility tree is inconsistent between engines, so the heading might be announced on some and not others. A real element with `aria-hidden` is deterministic. |
| Tri-state sorting | Makes the control's next effect unpredictable from its current state, for a return-to-original that most tables have no meaningful original to return to. |
| `role="grid"` by default | Removes native table navigation in exchange for a model that only helps when cells are interactive. |

## References

- W3C WAI-ARIA APG, [Table pattern](https://www.w3.org/WAI/ARIA/apg/patterns/table/) and [Grid pattern](https://www.w3.org/WAI/ARIA/apg/patterns/grid/)
- WCAG 2.2 SC 1.3.1, 1.3.2, 1.4.10, 2.1.1, 2.4.3, 2.4.6, 2.5.8, 4.1.2, 4.1.3
- PRD §9.8, AR-17
