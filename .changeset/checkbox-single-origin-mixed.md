---
'@aal/components': major
---

`aal-checkbox` no longer writes `aria-checked="mixed"`. The native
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
