# Tooltip — accessibility specification

**Component:** `@aal/components/tooltip` · **Status:** implemented against a **draft** pattern
**PRD reference:** §9.9 · **APG pattern:** [Tooltip](https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/)
**APG source read:** 2026-12-25
**Last updated:** 2026-12-25

---

## Read this before citing APG for this component

The APG Tooltip page carries a banner, verbatim:

> This design pattern is work in progress; it does not yet have task force
> consensus.

**There is no example page.** The URL where one would be returns **HTTP 404**;
it is tracked as an open issue against the APG itself.

So ADR-0012 — "follow the example where it contradicts the pattern" — has
nothing to follow. `AalTooltip` is specified primarily by **SC 1.4.13** and
**AR-21**, with APG as a secondary and admittedly incomplete source. Any
conformance claim for this component must say so.

## What APG does specify

Two bullets and one keyboard row. In full.

| Key      | APG result            |
| -------- | --------------------- |
| `Escape` | Dismisses the tooltip |

| Attribute          | On                                   |
| ------------------ | ------------------------------------ |
| `role="tooltip"`   | the tooltip container                |
| `aria-describedby` | the trigger, referencing the tooltip |

Plus three notes:

1. Focus stays on the triggering element while the tooltip is displayed.
2. If invoked by focus, it is dismissed when the trigger loses focus.
3. If invoked by pointer, it remains while the cursor is over the trigger
   **or the tooltip**.

All three are implemented. There is no `Tab` row because **tooltips do not
receive focus** — APG is explicit about that.

## What SC 1.4.13 requires that APG does not mention

| Requirement                                                                       | APG            | AAL |
| --------------------------------------------------------------------------------- | -------------- | --- |
| **Dismissible** without moving the pointer or focus                               | yes (`Escape`) | yes |
| **Hoverable** — the pointer can move onto the tooltip                             | yes (note 3)   | yes |
| **Persistent** until dismissed, the trigger loses focus, or it is no longer valid | **silent**     | yes |

APG conformance here is **not sufficient for WCAG conformance**, which is
worth stating plainly: a library that implemented exactly the APG Tooltip page
would fail SC 1.4.13 on persistence.

## Never the sole source of an accessible name

`aria-describedby` is a _description_. A control whose only label lives in a
tooltip is unnamed for anyone who never triggers one — which includes most
touch users, since there is no hover on a touchscreen.

This rule is **AAL's, not APG's**. The APG page says only that the trigger uses
`aria-describedby`; it never states this consequence. Recorded as ours.

## Known gaps in the implementation

### The trigger is found by guessing

`wireDescription()` runs `querySelector('button, a[href], input, select, textarea, [tabindex]')`
over the projected content and treats the **first match in DOM order** as the
trigger. APG assumes exactly one triggering element; AAL guesses which one.
With a single projected control this is correct and with two it is arbitrary.

### `aria-describedby` is written imperatively

It is set with `setAttribute` from the L4 component, outside Angular's template
binding. It is still a **single origin**, so the research claim holds — but
ENGINEERING.md says L4 must not own ARIA, and this does.

### PRD said CDK `AriaDescriber`; it does not use it

§9.9 claimed the tooltip was "wired by CDK `AriaDescriber`". It is hand-rolled;
`AriaDescriber` is imported nowhere. Corrected in the PRD on 2026-12-25.

Adopting `AriaDescriber` behind an L2 facade would fix both gaps above as a
side effect — CDK handles trigger identification and id management — and
ENGINEERING.md already mandates wrapping CDK where CDK solves the problem.

### `focusout` is bound on the host, not the trigger

So focus moving between two focusable descendants inside `<aal-tooltip>` hides
the tooltip, where APG note 2 dismisses only when **the trigger** loses focus.
Narrow, but real if a consumer projects more than one control.

### No show delay

APG says a tooltip "typically appears after a small delay". AAL shows
immediately. "Typically" is not a requirement, so this is a recorded divergence
rather than a failure. The 150 ms _hide_ delay is AAL's own, and is what makes
the tooltip hoverable.

## SC covered

**1.4.13** · 2.1.1 · 4.1.2

APG maps this pattern to no criteria at all; all three are AAL's mapping.

---

## Verification status

| Check                                                | Where                                            | Result                                    |
| ---------------------------------------------------- | ------------------------------------------------ | ----------------------------------------- |
| `role="tooltip"`, `aria-describedby` on the trigger  | `libs/components/alert/src/overlays.spec.ts`     | PASS                                      |
| Describes the trigger rather than naming it          | component spec                                   | PASS                                      |
| Shows on **focus**, not only hover                   | component spec                                   | PASS                                      |
| `Escape` dismisses without moving focus              | component spec                                   | PASS                                      |
| Hoverable — stays while the pointer is over it       | component spec                                   | PASS                                      |
| Hidden until hover or focus                          | component spec                                   | PASS                                      |
| axe                                                  | component spec                                   | PASS                                      |
| Contrast, all themes                                 | `tools/contrast-validator`                       | PASS — 120/120 across 3 themes            |
| forced-colors · reflow · RTL · text-spacing          | `e2e/`                                           | PASS (Chromium)                           |
| Bundle budget                                        | `tools/bundle-budget`                            | PASS — 1.7 KB of the 6 KB limit           |
| Storybook page                                       | `libs/components/tooltip/src/tooltip.stories.ts` | PASS                                      |
| **Trigger identification with >1 projected control** | —                                                | **NOT HANDLED** — first match wins        |
| **CDK `AriaDescriber`**                              | —                                                | **NOT USED** — hand-rolled; PRD corrected |
| SSR render + hydration                               | lint rules + id determinism                      | **PARTIAL**                               |
| NVDA + Firefox                                       | `docs/sr-scripts/tooltip.md`                     | **NOT RUN**                               |
| VoiceOver + Safari                                   | `docs/sr-scripts/tooltip.md`                     | **NOT RUN** — no macOS device available   |

## ADRs this spec requires

1. **Shipping against a work-in-progress APG pattern** — what the conformance
   claim may say when the source has no consensus and no example.
2. **CDK `AriaDescriber` vs the hand-rolled wiring** — adopting it also fixes
   trigger identification.
