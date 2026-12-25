# Link — accessibility specification

**Component:** `@aal/components/link` · **Status:** implemented, awaiting manual screen-reader verification
**PRD reference:** §9.9 · **APG pattern:** none — a native `<a href>`
**Last updated:** 2026-12-25

---

## Why there is a component at all

A link needs no JavaScript, and this one adds none to the interaction. It
exists for three things authors get wrong often enough that WebAIM counts them
every year: ambiguous link text, unannounced new tabs, and `aria-current`
expressed as a CSS class.

## Element and role

| Aspect      | Specification                                                                                                        |
| ----------- | -------------------------------------------------------------------------------------------------------------------- |
| **Element** | `<a href>`, always. A link that navigates is never a `<button>`, and a control that acts is never an `<a href="#">`. |
| **`href`**  | `input.required`. A link without one is not a link — it drops out of the tab order and out of the links list.        |
| **Name**    | Projected content. Never a `label` input (PRD §7.11 rule 4).                                                         |
| **Current** | `aria-current` as a typed union: `page`, `step`, `location`, `date`, `time`, `true`.                                 |

## Keyboard interaction

| Key                 | Result                    |
| ------------------- | ------------------------- |
| `Enter`             | Follows the link          |
| `Tab` / `Shift+Tab` | In and out. One tab stop. |

Native behaviour, unmodified. **`Space` does not activate a link** — that is
correct and deliberate: `Space` scrolls the page, and a link that swallowed it
would take away a primary means of reading.

## New tabs — AR-21 / SC 3.2.5

`newTab` renders `target="_blank" rel="noopener noreferrer"` **and** appends a
visually-hidden "(opens in a new tab)" to the accessible name.

The announcement is not optional politeness. A new tab silently breaks the
Back button, and for a screen-reader user the first sign is that Back no longer
works and the page they expected is gone. Warning before is the whole point;
after is useless.

`rel="noopener"` is a security requirement, not an accessibility one, but it
ships here because the two always travel together in practice.

## `aria-current` is not styling

A visual highlight tells a sighted user where they are. `aria-current` is the
only thing that tells everyone else, and the two must not drift apart — which
is why it is an input on the component rather than a class the consumer adds.

## Target size — SC 2.5.8

An inline link inside a paragraph is **exempt** from SC 2.5.8 ("inline"
exception). A standalone link — nav item, card link — meets 24×24 through
`--aal-target-min`. The component does not try to guess which it is; the
exception is documented so an author knows the rule rather than inferring it
from the implementation.

## Underlines

`underline` defaults to **true**. Removing the underline leaves colour as the
sole indicator that text is a link, which is SC 1.4.1 Use of Color. Setting
`underline="false"` is a documented opt-out for cases where another
non-colour indicator exists; it is not a styling preference.

## SC covered

1.3.1 · 1.4.1 · 1.4.3 · 2.1.1 · **2.4.4** · 2.4.7 · 2.5.8 · 4.1.2

## Known failures it prevents

- **A `<div onclick>` acting as a link.** Not expressible.
- **A new tab with no warning.**
- **"Click here"** — the name comes from projected content, so the author
  writes it where the reader sees it.
- **Colour-only link indication.**

---

## Verification status

| Check                                              | Where                                      | Result                                  |
| -------------------------------------------------- | ------------------------------------------ | --------------------------------------- |
| Renders `<a href>`, named by content               | `libs/components/link/src/link.spec.ts`    | PASS                                    |
| New-tab hint reaches the accessible name           | component spec                             | PASS                                    |
| `rel="noopener noreferrer"` with `target="_blank"` | component spec                             | PASS                                    |
| `aria-current` emitted for each union value        | component spec                             | PASS                                    |
| axe, every documented state                        | component spec                             | PASS                                    |
| Contrast, all themes                               | `tools/contrast-validator`                 | PASS — 120/120 across 3 themes          |
| forced-colors                                      | `e2e/forced-colors/`                       | PASS (Chromium)                         |
| Reflow at 320 px                                   | `e2e/a11y/`                                | PASS (Chromium)                         |
| RTL                                                | `e2e/rtl/mirroring.spec.ts`                | PASS (Chromium)                         |
| Text-spacing, 200% zoom                            | `e2e/text-spacing/adaptation.spec.ts`      | PASS (Chromium)                         |
| Bundle budget                                      | `tools/bundle-budget`                      | PASS — 2.0 KB of the 6 KB limit         |
| Storybook page                                     | `libs/components/link/src/link.stories.ts` | PASS                                    |
| SSR render + hydration                             | lint rules + id determinism                | **PARTIAL** — nothing server-rendered   |
| NVDA + Firefox                                     | `docs/sr-scripts/link.md`                  | **NOT RUN**                             |
| VoiceOver + Safari                                 | `docs/sr-scripts/link.md`                  | **NOT RUN** — no macOS device available |
