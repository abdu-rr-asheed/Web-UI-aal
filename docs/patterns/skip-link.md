# Skip Link — accessibility specification

**Component:** `@aal/components/skip-link` · **Status:** implemented, awaiting manual screen-reader verification
**PRD reference:** §9.9 · **APG pattern:** none — SC 2.4.1 Bypass Blocks
**Last updated:** 2026-12-25

---

## Why it exists

Without it, reaching the main content of a page with a 30-item navigation
costs 30 key presses — on every page. For a switch-access user, where each
activation is a deliberate physical effort, that is the difference between a
usable site and an unusable one.

There is no APG pattern because there is no widget: it is a link, and the
difficulty is entirely in the three things implementations routinely get wrong.

## The three failures it prevents

| Failure                                    | Why it happens                                                 | What AAL does                                                                                                                                                                        |
| ------------------------------------------ | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Hidden with `display: none`**            | The author wants it invisible until focused                    | The clip technique (`@aal/components/visually-hidden`). `display: none` removes it from the tab order, so the one control that exists for keyboard users is unreachable by keyboard. |
| **Skips visually but does not move focus** | `href="#main"` scrolls the viewport and nothing more           | Focus is moved explicitly. Otherwise the next `Tab` returns the user to the second nav item — they scrolled past nothing.                                                            |
| **Target cannot hold focus**               | `<main>` is not focusable, so `.focus()` silently does nothing | `tabindex="-1"` is applied to the target on activation: focusable programmatically, still not a tab stop.                                                                            |

## Element and role

| Aspect         | Specification                                                                                                                       |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| **Element**    | `<a href="#{targetId}">`. A real link, so it appears in the links list of a screen reader.                                          |
| **Position**   | **First focusable element in the document.** A skip link placed third skips nothing, so `A11yAssertService` reports it in dev mode. |
| **Name**       | Projected content. Conventionally "Skip to main content".                                                                           |
| **Visibility** | Visually hidden until focused, then visible — `:focus-visible` reveals it.                                                          |

## Keyboard interaction

| Key     | Result                                   |
| ------- | ---------------------------------------- |
| `Tab`   | Reaches it first, from a fresh page load |
| `Enter` | Moves focus **and** scroll to the target |

Native link behaviour throughout; no key is intercepted.

## Focus behaviour

| Moment                 | Behaviour                                                             |
| ---------------------- | --------------------------------------------------------------------- |
| Page load, first `Tab` | The skip link receives focus and becomes visible                      |
| On activation          | `tabindex="-1"` is set on the target, then the target is focused      |
| After activation       | The next `Tab` continues **from the target**, not from the navigation |

## Target size — SC 2.5.8

Visible only when focused, at which point it meets the 24×24 minimum with
`--aal-target-comfortable` padding.

## Forced colors — AR-19

The focused state uses the standard focus ring, which is an `outline` rather
than a `box-shadow`, so it survives.

## SC covered

**2.4.1** · 2.1.1 · 2.4.3 · 2.4.7 · 2.5.8 · 4.1.2

2.4.1 Bypass Blocks is the criterion this component exists for; the rest it
must not break.

---

## Verification status

| Check                                             | Where                                                | Result                                  |
| ------------------------------------------------- | ---------------------------------------------------- | --------------------------------------- |
| Is the first focusable element                    | `libs/components/skip-link/src/skip-link.spec.ts`    | PASS                                    |
| Moves focus to the target, not just scroll        | component spec                                       | PASS                                    |
| Applies `tabindex="-1"` to a non-focusable target | component spec                                       | PASS                                    |
| Visible on focus, clipped otherwise               | component spec                                       | PASS                                    |
| Dev assertion when not first in the document      | component spec                                       | PASS                                    |
| `Tab` reaches it from a fresh load                | `e2e/keyboard/docs-shell.spec.ts`                    | PASS                                    |
| axe, both states                                  | component spec                                       | PASS                                    |
| Contrast, all themes                              | `tools/contrast-validator`                           | PASS — 120/120 across 3 themes          |
| forced-colors                                     | `e2e/forced-colors/`                                 | PASS (Chromium)                         |
| Reflow at 320 px                                  | `e2e/a11y/`                                          | PASS (Chromium)                         |
| RTL                                               | `e2e/rtl/mirroring.spec.ts`                          | PASS (Chromium) — asserted directly     |
| Text-spacing, 200% zoom                           | `e2e/text-spacing/adaptation.spec.ts`                | PASS (Chromium)                         |
| Bundle budget                                     | `tools/bundle-budget`                                | PASS — 1.4 KB of the 6 KB limit         |
| Storybook page                                    | `libs/components/skip-link/src/skip-link.stories.ts` | PASS                                    |
| SSR render + hydration                            | lint rules + id determinism                          | **PARTIAL** — nothing server-rendered   |
| NVDA + Firefox                                    | `docs/sr-scripts/skip-link.md`                       | **NOT RUN**                             |
| VoiceOver + Safari                                | `docs/sr-scripts/skip-link.md`                       | **NOT RUN** — no macOS device available |

## Note

This component has a recorded history worth keeping: two of its tests failed
intermittently **on Ubuntu only**, and the diagnostic built to investigate
(`tabDiagnostic()`) is still in the spec, constructed lazily so it costs
nothing unless an assertion fails. The cause was never isolated; the failures
stopped recurring. Recorded rather than forgotten.
