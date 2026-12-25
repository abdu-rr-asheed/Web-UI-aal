# @aal/primitives

## 1.0.0

### Major Changes

- 0b91292: A dialog destroyed while still open now releases everything it took from the
  document: the scroll lock, `inert` on background content, and its layer on the
  shared dismiss stack.

  Before this, a route change — or an `@if` above the dialog flipping false —
  destroyed the component without any close running, leaving `<body>` with
  `overflow: hidden`, the background still `inert`, and a stale layer holding
  document-level `keydown` and `pointerdown` listeners. The user lands on a new
  page they cannot scroll or interact with, and nothing on screen explains why.

  **Marked major under ADR-0010** because `inert` on background content is a
  rendered attribute that changes the accessibility tree, and ADR-0010 applies
  "regardless of whether it fixes a defect". Judging it a patch because the old
  behaviour was a bug is precisely the reasoning that ADR forbids.

  Teardown deliberately does not invoke the close callback. That callback sets a
  `model` and emits an `output` on a component already being destroyed, which is
  what produced the flood of NG0953 "Unexpected emit for destroyed OutputRef"
  warnings. Destruction is not a close — nobody is left to hear about it.

  Found through cross-spec contamination in CI rather than through the dialog's
  own tests: sixteen leaked scroll locks had compounded into
  `padding-inline-end: 16384px` on a shared jsdom `<body>` and failed two
  unrelated tooltip and harness tests on Ubuntu.

- b148cbe: `AalSelect` now follows the APG select-only combobox example on three keyboard
  rows it previously diverged from (ADR-0012).

  | Key                             | Was                                                                     | Now                                                             |
  | ------------------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------- |
  | `Home` / `End`, collapsed       | Selected the first/last option **silently, with the popup shut**        | Opens the listbox at that option                                |
  | Printable characters, collapsed | Selected the first match silently                                       | Opens the listbox at the match                                  |
  | `Alt+↑`, open                   | Unimplemented — fell through to a plain `↑` and moved the active option | Commits the active option, closes, returns focus to the trigger |

  The first two changed the control's value on a keypress with nothing visible
  altered but the trigger's own text, and nothing announced — an **SC 3.2.2 On
  Input** question as well as an APG divergence. A code comment cited "APG
  behaviour" for it; no APG page describes selecting while closed. The pattern
  permits only "optionally moves **focus**", and the example opens the listbox.

  **Major under ADR-0010** — rendered keyboard bindings change. A consumer whose
  tests assert that typing into a closed select commits a value will fail, and
  should: that behaviour was wrong.

  Collapsed `↑` is deliberately unchanged. The pattern says focus the last
  option, the example says the first, and AAL opens on the _selected_ option —
  a third behaviour, and the one a native `<select>` gives. Moving the user's
  starting point away from their current value buys no accessibility gain.
  Recorded in ADR-0012 as a knowing divergence from both.

### Patch Changes

- @aal/a11y-core@1.0.0
