# Disclosure / Popover — accessibility specification

**Component:** `@aal/components/disclosure` · **Status:** implemented, with a specified behaviour missing
**PRD reference:** §9.9 · **APG pattern:** [Disclosure (Show/Hide)](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/)
**APG source read:** 2026-12-25
**Last updated:** 2026-12-25

---

## The smallest pattern in the APG

Two keyboard rows, one required state, one optional property. Reported at its
actual size.

## Keyboard interaction

| Key     | APG result                                                 | Source           | Implemented by        |
| ------- | ---------------------------------------------------------- | ---------------- | --------------------- |
| `Enter` | Activates the control and toggles the content's visibility | pattern          | the native `<button>` |
| `Space` | Activates the control and toggles the content's visibility | pattern          | the native `<button>` |
| `Tab`   | Moves focus to the disclosure button                       | **example only** | the native `<button>` |

**That is the whole table.** No arrows, no `Home`/`End`, and — importantly —
**no `Escape`**.

`Space` activating on _keyup_ rather than keydown comes from the native button
and is stricter than APG asks; the Disclosure pattern makes no distinction.

## States and properties

| Attribute       | On          | Status                                                                    |
| --------------- | ----------- | ------------------------------------------------------------------------- |
| `aria-expanded` | the button  | **Required**                                                              |
| `aria-controls` | the button  | **"Optionally"** in the pattern; unconditional in both examples, and here |
| —               | the content | APG prescribes **no role and no attribute** for the panel                 |

## Focus

APG specifies **nothing**. Neither the pattern page nor the FAQ example says
whether focus moves into the revealed content, and by omission plus the
keyboard table, focus stays on the trigger. That is what AAL does.

---

## Two things this component does not do that the PRD said it did

### `Escape` does not close it

PRD §9.9 said "`Enter`/`Space`; `Escape` closes". **The component binds no
keys at all** — there is no keydown handler anywhere in it. Corrected in the
PRD on 2026-12-25.

APG backs the code rather than the old spec: `Escape` appears only in the
_Disclosure Navigation_ example, not in the Disclosure pattern. A library
shipping `Escape` on a plain disclosure is shipping the navigation example's
behaviour under the base pattern's name.

**This remains an open decision.** The honest options are to implement
`Escape` for a popover variant only — matching where APG itself draws the line
— or to leave the base pattern minimal. Either way it is a rendered keyboard
binding and therefore **semver-major** under ADR-0010.

### Focus does not move into the panel

PRD §9.9 also said "focus moves into the popover only if it is interactive,
and returns on close". That claim has **no basis in APG Disclosure**, which
says nothing about focus, and the implementation does not do it either. Also
corrected.

---

## `role="region"` on the panel is AAL's addition

The panel renders `role="region"` with `aria-labelledby` pointing at the
trigger. APG prescribes no role; its FAQ example uses a bare `<div>`.

A named `region` is a **landmark**. An FAQ page of twenty disclosures
therefore produces twenty landmarks in the screen-reader landmark list, which
is noise rather than navigation. It is defensible for one large panel and
wrong for twenty small ones, and the component cannot tell which it is.

**Open:** making it opt-in would be better, and is breaking under ADR-0010.

## SC covered

1.3.1 · 2.1.1 · 2.4.7 · 2.5.8 · 4.1.2

> **SC 1.4.13 is deliberately absent**, though PRD §9.9 listed it. 1.4.13
> governs content triggered **by hover or focus**. A disclosure toggled by
> click, `Enter` or `Space` is outside its scope. It would apply to a
> hover-triggered popover variant; nothing in the current component is one.

---

## Verification status

| Check                                       | Where                                                  | Result                                                |
| ------------------------------------------- | ------------------------------------------------------ | ----------------------------------------------------- |
| `aria-expanded` toggles with the panel      | `libs/components/alert/src/overlays.spec.ts`           | PASS                                                  |
| `aria-controls` resolves to the panel       | component spec                                         | PASS                                                  |
| `Enter` and `Space` toggle (native)         | component spec                                         | PASS                                                  |
| Focus stays on the trigger                  | component spec                                         | PASS                                                  |
| axe, both states                            | component spec                                         | PASS                                                  |
| Contrast, all themes                        | `tools/contrast-validator`                             | PASS — 120/120 across 3 themes                        |
| forced-colors · reflow · RTL · text-spacing | `e2e/`                                                 | PASS (Chromium)                                       |
| Bundle budget                               | `tools/bundle-budget`                                  | PASS — 1.7 KB of the 6 KB limit                       |
| Storybook page                              | `libs/components/disclosure/src/disclosure.stories.ts` | PASS                                                  |
| **`Escape` closes**                         | —                                                      | **NOT IMPLEMENTED** — and no longer claimed           |
| **`role="region"` landmark pollution**      | —                                                      | **OPEN** — defensible for one panel, wrong for twenty |
| SSR render + hydration                      | lint rules + id determinism                            | **PARTIAL**                                           |
| NVDA + Firefox                              | `docs/sr-scripts/disclosure.md`                        | **NOT RUN**                                           |
| VoiceOver + Safari                          | `docs/sr-scripts/disclosure.md`                        | **NOT RUN** — no macOS device available               |

## ADRs this spec requires

1. **`Escape` on a disclosure** — implement for a popover variant only
   (matching APG's own split), or leave the base pattern minimal. Major.
2. **`role="region"` on the panel** — opt-in rather than always. Major.
