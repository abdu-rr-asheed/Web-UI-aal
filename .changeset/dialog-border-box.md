---
'@aal/components': minor
---

`aal-dialog` now sets `box-sizing: border-box`, fixing an SC 1.4.10 Reflow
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
