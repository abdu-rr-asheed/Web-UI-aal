---
'@aal/components': minor
---

`aal-text-field` now reports an empty or whitespace-only `label` through
`A11yAssertService` in dev mode, naming the placeholder when one is present.

The guard that was meant to catch this called `announcer.polite('')`, which
announces nothing — it looked like a check and silently passed everything. The
component had never injected `A11yAssertService` at all.

No rendered ARIA, role or keyboard binding changes, so this is not major under
ADR-0010. It is minor rather than patch because a dev build that was previously
silent will now report: with `assertions: 'throw'` the message reaches
`ErrorHandler`, and with the default it is logged. Production is unaffected —
assertions are dev-mode only.
