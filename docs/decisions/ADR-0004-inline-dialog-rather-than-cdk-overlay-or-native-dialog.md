# ADR-0004 — Inline rendering with a CDK focus trap, rather than CDK Overlay or the native `<dialog>` element

**Status:** Accepted — records a decision already shipped
**Date:** 2026-12-23
**PRD reference:** §9.4, §9.5, §6.3.1, Appendix D
**Supersedes / superseded by:** —

---

## Context

Three ways exist to put a modal dialog on screen in Angular 22, and the PRD
chose one of them before any of it was built.

**PRD §9.5 specifies a CDK Overlay container**, with the native `<dialog>`
element named as the alternative this ADR was reserved to reject. §9.4 likewise
specifies "button trigger + CDK-overlay listbox" for Select.

**Neither was built.** `AalDialog` renders its container inline with `@if` and
a sibling scrim; `AalSelect` renders its listbox inline below the trigger.
`@angular/cdk/overlay` is imported nowhere in the library — the only CDK
packages used are `@angular/cdk/a11y` (focus trap, live announcer, key
managers) and `@angular/cdk/bidi`.

So this ADR cannot do the job it was reserved for. It records the decision that
was actually taken, and corrects the PRD, which is the source of truth and
currently describes an architecture that does not exist.

## Options

### A. Native `<dialog>` with `showModal()`

The platform's own modal. Free top-layer rendering, free `::backdrop`, free
inertness of everything beneath, free `Escape`, and a browser-maintained
implementation that assistive technology vendors test against directly.

Against it:

- **`showModal()` is imperative and sits outside Angular's rendering model.**
  Binding it to a signal means an effect that calls a DOM method, and the two
  can disagree — which is exactly the bug this project already shipped once,
  when the dialog's `open` model was bridged in a constructor microtask and
  closing left the background inert forever.
- **Focus-on-open is the browser's, not ours.** The resolution order in §9.5 —
  `[aalFocusInitial]` → first tabbable → the container — and the refusal to
  focus a destructive action are AAL guarantees. `showModal()` applies its own
  rule and gives no hook to override it before focus moves.
- **`::backdrop` is unstyleable by the design-token system.** It is outside the
  component's DOM, so `--aal-*` custom properties inherited through the
  component tree do not reach it, and the contrast validator cannot see it.
- **Nested dialogs rely on the top layer**, whose stacking AAL does not control,
  while the dismiss-layer stack that makes `Escape` close only the top-most
  dialog is AAL's own.

### B. CDK Overlay — what the PRD specified

A mature, well-tested portal and positioning system. The obvious choice for a
library that already depends on CDK.

Against it:

- **A portal moves the dialog out of its own DOM subtree.** For the dialog this
  is survivable; for Select it is not, because `aria-activedescendant` points
  from a trigger to an option in a detached subtree, and the implicit
  relationship browsers use to resolve that reliably is gone.
- **Positioning becomes a thing that can occlude the focused element.**
  SC 2.4.11 Focus Not Obscured is a hard requirement (AR-*), and with Select
  the trigger _keeps DOM focus while the popup is open_ — so a popup that
  overlapped its trigger would hide the focused element by construction. A
  flexible position strategy constrained never to do that is achievable, but it
  is a constraint to maintain and test rather than one the layout makes
  impossible.
- **It is a second rendering model to reason about** alongside Angular's own,
  for a component set that needs neither collision detection nor arbitrary
  positioning.

### C. Inline rendering with an explicit focus trap — what ships

The container is rendered by `@if` inside the component, with a sibling scrim.
Modality comes from three things applied together: `aria-modal="true"`, `inert`
on background siblings (applied by walking up from the container and inerting
siblings at each level), and the visible scrim.

## Decision

**AAL renders modal and popup surfaces inline, in the component's own DOM
subtree, and uses `@angular/cdk/a11y` for focus trapping only. CDK Overlay is
not used anywhere in the library, and the native `<dialog>` element is not
used.**

This is not a rejection of CDK. PRD §6.3.1 says to wrap CDK where CDK already
solves the problem, and that is exactly what `FocusTrapFacade` does — the
project does not reimplement focus trapping, live regions or key managers. The
decision is narrower: CDK's _overlay_ solves a positioning problem AAL does not
have, at the cost of a DOM relationship AAL does need.

## Consequences

**The accessibility tree keeps its structure.** A dialog's content stays where
the author wrote it, and Select's options stay inside the trigger's subtree.
`aria-activedescendant`, `aria-controls` and `aria-labelledby` all resolve
within one subtree, which is also why the e2e suite can assert they point at
real elements.

**SC 2.4.11 is satisfied by layout rather than by configuration.** The listbox
is positioned below the trigger and cannot cover it. `e2e/keyboard/select.spec.ts`
asserts the geometry rather than trusting the CSS, so the guarantee is measured.

**AAL owns modality, and must keep owning it.** There is no top layer doing it
for us. `inert` is what actually carries the guarantee — `aria-modal` is the
announcement, and APG itself warns that screen-reader support for it varies.
This is load-bearing: if `inert` is ever not applied, the dialog is a lie.

**AAL owns teardown, and got it wrong once.** A dialog destroyed while open
left `<body>` scroll-locked, the background inert and a stale layer on the
dismiss stack. The native `<dialog>` would have made that impossible; option C
made it possible and it duly happened. Fixed on 2026-12-23 and recorded as
failure mode 6 in `docs/patterns/dialog.md`. **This is the real cost of this
decision, and it is the honest entry in this ADR** — the alternative had a
failure mode we would never have had to find.

**No collision detection.** A dialog near the viewport edge, or a Select near
the bottom of a long page, is positioned by CSS alone. Acceptable for the
current component set; the first component that genuinely needs flipping or
shifting re-opens this decision rather than bolting a position strategy onto
this one.

**The PRD is wrong and must be corrected.** §9.5 "CDK overlay container" and
§9.4 "button trigger + CDK-overlay listbox" describe an architecture that was
never built. Both need amending to match. Flagged here rather than edited,
because the PRD is the source of truth and amending it is the author's call —
but leaving it is worse, since the dissertation's architecture chapter would
otherwise describe a system that does not exist.

## Alternatives not considered

A third-party floating-element library (Floating UI and similar). NFR-09
discourages casual dependencies, and the positioning problem this decision
avoids is the only thing such a library would solve.
