---
'@aal/components': major
---

`aal-alert`'s dismiss button has moved **outside** the live region. It remains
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
