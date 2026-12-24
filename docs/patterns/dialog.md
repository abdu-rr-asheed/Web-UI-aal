# Dialog (Modal) — accessibility specification

**Component:** `@aal/components/dialog` · **Status:** implemented, awaiting manual screen-reader verification
**PRD reference:** §9.5 · **Decision record:** [ADR-0004](../decisions/ADR-0004-inline-dialog-rather-than-cdk-overlay-or-native-dialog.md) · **APG pattern:** [Dialog (Modal)](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)
**APG source read:** 2026-12-24
**Last updated:** 2026-12-24

---

## Why this component matters more than the others

The dialog is the complex widget that most reliably fails accessibility review
in mainstream libraries, and the failures are consistent enough to enumerate:

1. **Focus is never moved into the dialog**, so a screen-reader user has no
   idea it opened and keeps reading the page behind it.
2. **Background content stays readable in browse mode.** A focus trap stops
   `Tab` escaping, but without `inert` the virtual cursor walks straight into
   content the user cannot reach. `aria-modal` promises this and does not
   deliver it.
3. **Focus is lost on close** — restored to `<body>`, so the keyboard user is
   dumped at the top of the document.
4. **Nested dialogs collapse.** One `Escape` closes both, losing the user's
   work with no explanation.
5. **Focus lands on the destructive action**, so `Enter` deletes something.
6. **A dialog destroyed while open gives nothing back.** A route change, or an
   `@if` above it flipping false, destroys the component without any close
   running — leaving `<body>` scroll-locked, the background still `inert`, and
   a stale layer on the dismiss stack holding document listeners. The user
   lands on a page they cannot scroll or interact with, and nothing explains
   why.

Each has a test named after it. Failure mode 6 was added on 2026-12-23: it was
not found by any dialog test, but by sixteen leaked scroll locks compounding
into `padding-inline-end: 16384px` on a shared jsdom `<body>` and failing two
unrelated tooltip and harness tests on Ubuntu.

## Element and role

| Aspect          | Specification                                                                                                                                                       |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Element**     | A `<div>` container rendered inline by `@if`, with a sibling scrim.                                                                                                 |
| **Role**        | `role="dialog"`, or `role="alertdialog"` via `variant`.                                                                                                             |
| **Modality**    | `aria-modal="true"`, **and** background siblings marked `inert`, **and** a visible scrim. All three, always — see "On `aria-modal`" below.                          |
| **Name**        | `aria-labelledby` → the `<h2>` title. Required: `heading` is `input.required<string>()`.                                                                            |
| **Description** | `aria-describedby` → the description paragraph, emitted **only when a description exists**. A dangling reference announces nothing while looking correct in markup. |

### `dialog` vs `alertdialog`

`alertdialog` is for an urgent interruption the user must answer before
continuing — a destructive confirmation, a session about to expire. Screen
readers treat it more assertively and announce the description immediately.
Using it for an ordinary form dialog is the accessibility equivalent of crying
wolf: the extra urgency stops meaning anything.

Note that **`alertdialog` is a separate APG pattern** with its own page. AAL
folds it into this component as a `variant`, which is a deliberate
simplification — the two patterns differ in announcement semantics, not in
keyboard or focus behaviour.

### Why the input is called `variant` and not `role`

An input named `role` shadows the global HTML attribute. Angular set the input
_and_ left `role="alertdialog"` on the host element, so the accessibility tree
contained two alertdialogs — an empty host and the real container, with
`getByRole` finding the empty one first. **An input must never share a name
with a global ARIA attribute.** The same class of bug later appeared on the
text field's `autocomplete` input, found by Pa11y rather than axe.

## Keyboard interaction

The APG defines exactly **three** keys for this pattern. There are no arrow
keys, no `Home`/`End`, and no `Enter`/`Space` rows.

| Key         | APG result                                                                           | Implemented by                                    |
| ----------- | ------------------------------------------------------------------------------------ | ------------------------------------------------- |
| `Tab`       | Moves to the next tabbable element in the dialog; from the last, wraps to the first. | CDK `ConfigurableFocusTrap` via `FocusTrapFacade` |
| `Shift+Tab` | Moves to the previous tabbable element; from the first, wraps to the last.           | the same                                          |
| `Escape`    | Closes the dialog.                                                                   | `DismissService`, through the shared layer stack  |

Everything else is an AAL extension or is out of the pattern's scope, and is
labelled as such below.

### Nesting — an AAL extension, not APG

`Escape` closes **only the top-most layer**, so a confirm dialog opened from
inside a form dialog closes only itself. The APG pattern text is silent on
nesting, and its reference example _replaces_ one dialog with another rather
than stacking them. AAL's dismiss-layer stack is therefore a deliberate
extension beyond the source, recorded here so the dissertation does not cite
APG for it.

## Focus behaviour

| Moment                         | Behaviour                                                                                                                                                             |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **On open**                    | Resolution order: `[aalFocusInitial]` → the first focusable descendant → the container itself, given `tabindex="-1"`.                                                 |
| **Never**                      | Focus is not placed on a destructive action. See below.                                                                                                               |
| **While open**                 | Trapped. Background siblings receive `inert`, walking up from the container and inerting siblings at each level.                                                      |
| **On close**                   | Restored to the invoking element, captured _before_ focus moved.                                                                                                      |
| **On close, invoker gone**     | Falls back `<main>` → `<h1>` → `<body>`, giving the fallback `tabindex="-1"` if needed. Focus is never silently lost.                                                 |
| **On close, invoker obscured** | Restoration runs through `FocusObscuringGuard` — the trigger may now sit under a sticky header, and restoring focus somewhere invisible is its own SC 2.4.11 failure. |

### Never auto-focus a destructive action

The resolution order would otherwise put focus on a confirmation dialog's
Delete button whenever it happens to come first in the DOM, so a screen-reader
user pressing `Enter` to acknowledge the dialog destroys something.

The component checks for a `data-aal-destructive` control at the head of the
tab order and **reports it in dev mode** rather than silently focusing it. It
is not auto-corrected: moving focus somewhere the author did not expect is its
own surprise, and the real fix is button order — Cancel before Delete, which
is the platform convention on every OS.

The APG states the same rule as a recommendation ("focus the least destructive
action"); AAL makes it a dev-mode failure.

### Focusing the container is a divergence from the APG example

The APG's reference example advises **not** making the dialog element
focusable, because a visible focus indicator is hard to render on an element
that large. AAL focuses the container as a last resort, when nothing inside
could take focus at all.

The pattern text is silent, so this is not a contradiction with the normative
part — but the alternative (refusing to open, or asserting in dev) is
defensible and this choice is currently unrecorded. **Needs an ADR.**

### Tabbable or focusable?

The APG pattern text says the trap cycles **tabbable** elements; its example
says **focusable**. These are not the same set — a `tabindex="-1"` element is
focusable but not tabbable. AAL implements _tabbable_, via CDK.

This is a genuine self-divergence in the source rather than an AAL decision,
and it is recorded here because it is the kind of ambiguity the dissertation's
engine-divergence analysis exists to surface.

## States and properties

| State        | Attribute                                      | Notes                                                              |
| ------------ | ---------------------------------------------- | ------------------------------------------------------------------ |
| Modality     | `aria-modal="true"`                            | Plus `inert`, plus a scrim.                                        |
| Name         | `aria-labelledby` → title id                   | The title is an `<h2>`, so screen-reader users can navigate to it. |
| Description  | `aria-describedby` → description id, or absent | Never a dangling id.                                               |
| Role variant | `role="dialog"` / `"alertdialog"`              | From `variant`.                                                    |
| Open         | —                                              | Not an ARIA state. The dialog is absent from the DOM when closed.  |

### On `aria-modal`

The APG says to mark a dialog modal **only when both** (a) code prevents all
users from interacting with outside content and (b) visual styling obscures it.
Marking a dialog modal when it is not actually inert cuts AT users off from
content they can still reach visually.

AAL satisfies both unconditionally: `inert` is applied by the focus trap, and
the scrim is rendered on every open. There is no variant that ships one without
the other, so `aria-modal` is never a lie.

The APG also warns that **`aria-modal` support varies between screen readers**.
`inert` is what actually carries the guarantee here; `aria-modal` is the
announcement. This is one of the things the manual NVDA and VoiceOver passes
are for, and it is why that DoD box cannot be replaced by automation.

## Dismissal

| Action             | Dismisses?                                | Why                                                                                                                                                                       |
| ------------------ | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Escape`           | **Yes** — top layer only                  | APG.                                                                                                                                                                      |
| Close button       | **Yes**, when `dismissible` (the default) | The APG's only "strongly recommended" item is a visible close control in the tab sequence.                                                                                |
| Clicking the scrim | **No**                                    | Accidental dismissal loses work, and users with motor impairments mis-click far more often than the pattern's popularity suggests. The scrim is `aria-hidden` decoration. |

## Scroll and motion

- Body scroll is locked while open and restored on close, via
  `ScrollLockService`. Order matters: lock first so the page cannot shift under
  the user while focus is moving; unlock after the trap releases.
- **There is no entry or exit animation to disable.** A dialog that fades in
  delays the moment focus becomes visible, and a scaling overlay is actively
  unpleasant for a user with a vestibular condition. AR-20 is met by not
  having the animation, which is recorded in `dialog.css`.

## Forced colors — AR-19

Custom colours are discarded under `forced-colors: active`, so without an
explicit border the dialog and the page behind it become one flat surface. The
container therefore sets `border-color: CanvasText` and a medium border width
in that mode.

## Reflow — AR-17 / SC 1.4.10

The dialog is width-constrained with a max, not a fixed width, and the action
row is `flex-wrap`. At 320 px the buttons stack rather than overflow.

> **This was broken until 2026-12-24,** and the claim above was false. Nothing
> in the library sets a `box-sizing` reset, so the CSS default of `content-box`
> applied: `inline-size: min(90vw, 32rem)` sized the _content_ box and 2rem of
> padding plus the border were added on top. At a 320 px viewport a nominally
> 288 px dialog rendered **338 px** wide, and because it is centred it
> overflowed by 9 px on _both_ sides — content past the left edge cannot be
> scrolled to at all. Fixed with `box-sizing: border-box`; found by the
> forced-colors and reflow sweep, not by review.

## SC covered

1.3.1 · 2.1.1 · **2.1.2** · 2.4.3 · 2.4.7 · **2.4.11** · 4.1.2 · 4.1.3

Bold are new in WCAG 2.2.

**SC 2.1.2 No Keyboard Trap is the load-bearing one.** A modal dialog is a
deliberate focus trap; `Escape` and the visible close button are what make it
conformant rather than a violation.

> **PRD inconsistency, unresolved.** §9.5 line 1137 also lists **SC 2.3.3
> Animation from Interactions**. That criterion is **Level AAA** and is **not
> in PRD Appendix B** — Appendix B lists 2.3.1 only, and AR-20 itself marks
> 2.3.3 as "A/AAA". It is omitted from the list above. §9.5 should either drop
> it or justify an AAA criterion appearing in an AA scope list. Flagged, not
> edited: the PRD is the source of truth and this is not mine to change.

## Known failure it prevents

All five listed at the top. The one worth restating: **background content
marked `inert`, not merely trapped.** A focus trap alone stops `Tab` and does
nothing for a screen-reader user in browse mode, who reads straight into
content they cannot interact with. This is the failure `aria-modal` is widely
assumed to prevent and does not.

---

## Divergences from PRD §9.5

| #   | §9.5 says                                                                                        | What ships                                                     | Assessment                                                                                                                                                                                                                                                                                       |
| --- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | **CDK overlay container**; `<dialog>` evaluated as an alternative and documented in **ADR-0004** | Rendered inline by `@if` with a sibling scrim. No CDK overlay. | **Now recorded.** [ADR-0004](../decisions/ADR-0004-inline-dialog-rather-than-cdk-overlay-or-native-dialog.md), written 2026-12-23, documents the three options and why inline rendering won. `@angular/cdk/overlay` is imported nowhere in the library. §9.5 still needs amending to match.      |
| 2   | Focus on open falls back to "the dialog container (`tabindex="-1"`)"                             | Implemented exactly as specified                               | Matches §9.5, but contradicts the APG example. Needs an ADR, as above.                                                                                                                                                                                                                           |
| 3   | `aria-describedby` bound "when present"                                                          | Implemented                                                    | The APG additionally says to **omit** `aria-describedby` when the description contains lists, tables or multiple paragraphs. AAL's `description` input is a plain string, so it cannot contain those — the constraint is satisfied structurally rather than by policy. Worth stating; not a gap. |
| 4   | Scroll position restored on close                                                                | Implemented via `ScrollLockService`                            | Matches.                                                                                                                                                                                                                                                                                         |
| 5   | Entry/exit animation disabled under `prefers-reduced-motion`                                     | No animation exists at all                                     | Stronger than specified.                                                                                                                                                                                                                                                                         |
| 6   | Focus-on-close fallback to "nearest heading or `<main>`"                                         | `<main>` → `<h1>` → `<body>`                                   | Matches, with the order made explicit.                                                                                                                                                                                                                                                           |

---

## Verification status

| Check                                          | Where                                                                              | Result                                                                                                                                                                                                 |
| ---------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Named `alertdialog` in the computed tree       | `e2e/keyboard/dialog.spec.ts`                                                      | PASS                                                                                                                                                                                                   |
| Focus moves inside on open                     | e2e                                                                                | PASS                                                                                                                                                                                                   |
| Focus not placed on the destructive action     | e2e                                                                                | PASS                                                                                                                                                                                                   |
| Background marked `inert` (failure mode 2)     | e2e                                                                                | PASS                                                                                                                                                                                                   |
| Background controls cannot be activated        | e2e                                                                                | PASS                                                                                                                                                                                                   |
| `Tab` trapped, cycles (SC 2.1.2)               | e2e                                                                                | PASS                                                                                                                                                                                                   |
| `Shift+Tab` trapped the same way               | e2e                                                                                | PASS                                                                                                                                                                                                   |
| `Escape` closes                                | e2e                                                                                | PASS                                                                                                                                                                                                   |
| Focus returns to the trigger, never `<body>`   | e2e                                                                                | PASS                                                                                                                                                                                                   |
| `inert` removed on close                       | e2e                                                                                | PASS                                                                                                                                                                                                   |
| Scroll lock released when destroyed while open | `libs/components/dialog/src/dialog.spec.ts`                                        | PASS — added 2026-12-23; fails without the fix                                                                                                                                                         |
| `inert` removed when destroyed while open      | component spec                                                                     | PASS — added 2026-12-23; fails without the fix                                                                                                                                                         |
| Destruction does not emit `closed`             | component spec                                                                     | PASS — regression guard only; it does not fail without the fix, since nothing emits either way                                                                                                         |
| `aria-describedby` resolves to a real element  | e2e                                                                                | PASS                                                                                                                                                                                                   |
| Scroll locked and restored                     | e2e                                                                                | PASS                                                                                                                                                                                                   |
| Five failure modes, unit-level                 | `libs/primitives/dialog/src/dialog.spec.ts`                                        | PASS                                                                                                                                                                                                   |
| Component states, axe                          | `libs/components/dialog/src/dialog.spec.ts`                                        | PASS                                                                                                                                                                                                   |
| Contrast, all themes                           | `tools/contrast-validator`                                                         | PASS — 120/120 across 3 themes                                                                                                                                                                         |
| Cross-engine a11y tree                         | e2e, Chromium + Firefox + WebKit in CI                                             | PASS                                                                                                                                                                                                   |
| forced-colors                                  | `e2e/forced-colors/`                                                               | PASS (Chromium) — Playwright emulates forced colours nowhere else                                                                                                                                      |
| Reflow at 320 px                               | `e2e/a11y/`                                                                        | PASS (Chromium)                                                                                                                                                                                        |
| RTL                                            | `e2e/rtl/mirroring.spec.ts`                                                        | PASS (Chromium) — arrow inversion, mirroring, no overflow, components operable                                                                                                                         |
| SSR render + hydration                         | `eslint.config.js` (SSR-safety rules) + `libs/a11y-core/src/lib/a11y-core.spec.ts` | **PARTIAL** — browser globals are now a lint error and id generation is proven deterministic across fresh injectors, but no component has ever been rendered by `platform-server`. See the note below. |
| Text-spacing override, 200% zoom               | `e2e/text-spacing/adaptation.spec.ts`                                              | PASS (Chromium) — SC 1.4.12 overrides and 200% root size applied together, at a 640px viewport                                                                                                         |
| Nested-dialog `Escape` (AAL extension)         | primitive spec only                                                                | **PARTIAL** — unit-tested, no e2e                                                                                                                                                                      |
| `alertdialog` announcement semantics           | —                                                                                  | **NOT VERIFIABLE** by automation — needs the manual passes                                                                                                                                             |
| Storybook page                                 | `libs/components/dialog/src/dialog.stories.ts`                                     | PASS — one story per documented state, so addon-a11y audits each                                                                                                                                       |
| Bundle budget                                  | —                                                                                  | **NOT MEASURED**                                                                                                                                                                                       |
| NVDA + Firefox                                 | —                                                                                  | **NOT RUN**                                                                                                                                                                                            |
| VoiceOver + Safari                             | —                                                                                  | **NOT RUN** — no macOS device available                                                                                                                                                                |

This component has the strongest automated evidence in the library and is still

> **On the SSR row.** The Definition of Done asks for a server render and a
> clean hydration. Two of the three ways that fails are now closed
> structurally: a direct `document`, `window`, `localStorage` or
> `sessionStorage` reference anywhere in `libs/` is a lint error (the library
> was already clean — nothing had been enforcing it), and `AriaIdService` is
> tested to emit an identical sequence from a fresh injector, which is what
> makes server and client markup agree.
>
> The third is not closed: **no component in this library has ever been
> rendered by `platform-server`.** There is no SSR setup to do it with — no
> `@angular/ssr`, no server entry — and adding a Node server would contradict
> [ADR-0001](../decisions/README.md) ("no runtime backend; static distribution
> only"). Prerendering would satisfy both, and is the right shape for this
> project, but it is infrastructure that does not exist yet rather than a test
> that was not written. Recorded as PARTIAL rather than claimed.
> **not** Definition-of-Done complete.

## ADRs this spec requires

1. **ADR-0004 — inline rendering vs CDK overlay vs native `<dialog>`.** Reserved
   in Appendix D, referenced by §9.5, never written. The component diverges from
   the PRD here, so this is the highest-priority gap.
2. **Focusing the dialog container as a last resort** — contradicts the APG
   example. Decide between container focus, refusing to open, and a dev-mode
   assert.
3. **Nested-dialog `Escape` semantics** — AAL's layer stack is an extension
   beyond APG and should be recorded as a decision rather than inferred from
   the source.
4. **Folding `alertdialog` into a `variant`** — it is a separate APG pattern.
