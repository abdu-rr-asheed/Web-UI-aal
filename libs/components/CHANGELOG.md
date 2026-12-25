# @aal/components

## 1.0.0

### Major Changes

- 9d9e039: `aal-alert`'s dismiss button has moved **outside** the live region. It remains
  in the same place visually; only the boundary of what gets announced changes.

  `aria-atomic="true"` tells assistive technology to present the entire region as
  the message whenever any part of it changes, and a control's accessible name is
  part of that text alternative. So an alert meant to announce _"Error: payment
  declined"_ announced _"Error: payment declined, Dismiss message"_ — the label of
  a button read as though it were part of the sentence.

  **Major under ADR-0010:** the DOM structure around a live region changes, and a
  consumer asserting that the dismiss button is a descendant of `[aria-live]`
  will fail. It should.

  APG offers no guidance here at all. The words _interactive_, _focusable_,
  _dismiss_, _close_ and _button_ appear nowhere on the Alert pattern page, and
  its example's container receives text only. A dismissible toast — one of the
  commonest components on the web — has no normative answer in the APG. The
  placement is therefore AAL's documented decision, recorded in
  `docs/patterns/alert.md`.

- 921498e: `aal-checkbox` no longer writes `aria-checked="mixed"`. The native
  `indeterminate` property alone carries the mixed state, which the platform maps
  to `checked="mixed"` in the accessibility tree.

  **The computed accessibility tree is unchanged.** What changes is the rendered
  DOM: the attribute is gone. A consumer asserting
  `toHaveAttribute('aria-checked', 'mixed')` will fail and should switch to
  asserting the state — `getByRole('checkbox', { checked: 'mixed' })` — which is
  what a screen reader actually receives.

  Marked **major** under ADR-0010: a rendered ARIA attribute is removed.

  ### Why

  Writing the attribute alongside the property gave one ARIA state two origins,
  contradicting the single-origin rule the library's central claim rests on.

  Measuring it settled the question more bluntly than expected. In Chromium's
  real accessibility tree, read over CDP, and in WebKit:

  | markup                                          | computed            |
  | ----------------------------------------------- | ------------------- |
  | native `indeterminate`, no `aria-checked`       | `checked=mixed`     |
  | native `indeterminate` + `aria-checked="mixed"` | `checked=mixed`     |
  | `aria-checked="mixed"`, no `indeterminate`      | **`checked=false`** |

  The last row is the finding. ARIA in HTML prohibits `aria-checked` on
  `input[type=checkbox]` precisely because the native state already maps, and
  browsers ignore it. The attribute was never a competing origin — it was inert,
  and its presence merely implied AAL authored a state the platform owns.

  `aal-switch` keeps its `aria-checked`, deliberately. The same measurement shows
  it is redundant in the browser tree, but overriding a native element's role is
  exactly where a screen reader may stop following the HTML-AAM mapping, and a
  browser accessibility tree is not an assistive technology. That is an explicit,
  bounded exception for the manual NVDA and VoiceOver passes to settle.

- ca3df8e: `aal-radio-group` now exposes `aria-invalid="true"` on its `<fieldset>` once
  the group is touched and an error is set.

  **This is a breaking change under ADR-0010.** The rendered accessibility tree
  gains an attribute it did not have, so a consumer asserting on the group's ARIA
  will see a new value. PRD §9.3 required it; it was never implemented. Until now
  the error text rendered and `aria-describedby` pointed at it, so the group
  looked correct while nothing exposed it as invalid.

  The attribute sits on the group, not on each radio: a radio group is one
  control with several values, and marking every option invalid would have a
  screen reader announce "invalid" once per radio as the user arrows through
  them. It is gated on `touched` for the same reason the text field's is — a
  fresh form should not announce "invalid" on a group the user has not reached.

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

### Minor Changes

- 48a519a: `aal-dialog` now sets `box-sizing: border-box`, fixing an SC 1.4.10 Reflow
  failure at 320 CSS px.

  Nothing in the library sets a global `box-sizing` reset, so the CSS default of
  `content-box` applied. `inline-size: min(90vw, 32rem)` therefore sized the
  **content** box, and 2rem of padding plus the border were added on top: at a
  320px viewport a nominally 288px dialog rendered **338px** wide. Because the
  dialog is centred it overflowed by 9px on _both_ sides, and content past the
  left edge cannot be scrolled to at all.

  Consumers will see the dialog render ~50px narrower at every size, since the
  declared width is now the border-box width — which is what the `min(90vw, …)`
  was always meant to express. No rendered ARIA, role or keyboard binding
  changes, so this is minor rather than major under ADR-0010.

  Found by `e2e/a11y/forms-reflow.spec.ts`, added in the same change. The
  component had claimed this box in its Definition of Done on the strength of a
  Playwright project that matched no files.

- ca3df8e: `aal-text-field` now reports an empty or whitespace-only `label` through
  `A11yAssertService` in dev mode, naming the placeholder when one is present.

  The guard that was meant to catch this called `announcer.polite('')`, which
  announces nothing — it looked like a check and silently passed everything. The
  component had never injected `A11yAssertService` at all.

  No rendered ARIA, role or keyboard binding changes, so this is not major under
  ADR-0010. It is minor rather than patch because a dev build that was previously
  silent will now report: with `assertions: 'throw'` the message reaches
  `ErrorHandler`, and with the default it is logged. Production is unaffected —
  assertions are dev-mode only.

### Patch Changes

- @aal/tokens@1.0.0
- @aal/a11y-core@1.0.0
