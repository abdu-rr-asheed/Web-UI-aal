# Accordion — accessibility specification

**Component:** `@aal/components/accordion` · **Status:** implemented, awaiting manual screen-reader verification
**PRD reference:** §9.9 · **APG pattern:** [Accordion](https://www.w3.org/WAI/ARIA/apg/patterns/accordion/)
**Last updated:** 2026-12-14

---

## Element and role

| Aspect             | Specification                                                                                                                                                      |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Section header** | `<h2>`–`<h6>` (author's choice) wrapping a `<button>`. Never a styled `<div>`, and never a heading with a click handler.                                           |
| **Trigger**        | Native `<button>` with `aria-expanded` and `aria-controls`.                                                                                                        |
| **Panel**          | `<div role="region">` named by `aria-labelledby` pointing at its trigger.                                                                                          |
| **State**          | `AalDisclosureSet` (L3) — the same primitive that drives `AalNav`'s submenus. "Several disclosures with a shared open policy" is one pattern wearing two costumes. |

## The heading is the point

An accordion is more than a stack of disclosures because its sections are real
headings. Screen-reader users navigate by heading more than by any other
means, so "next heading" should step through the sections. An accordion whose
headers are buttons alone is invisible to that.

**The level is a required decision, not a default.** A component that hardcodes
`<h3>` produces a broken document outline the moment it is placed under an
`<h4>` — a real SC 1.3.1 / 2.4.6 failure that looks like nothing on screen.
`headingLevel` is an input, clamped to 2–6 so an out-of-range value degrades to
a valid heading rather than emitting invalid markup.

The heading itself carries no visual weight; the trigger inside it is styled.
That keeps the level a semantic choice rather than a typographic one.

## Accessible name

- **Each trigger** is named by its `heading` input.
- **Each panel region** is named by `aria-labelledby` pointing at its trigger,
  so entering a panel announces which section it belongs to.
- **The expand marker** is `aria-hidden` — `aria-expanded` already carries the
  state, and "triangle" adds nothing.

## Keyboard interaction

| Key               | Result                                              | Implemented by        |
| ----------------- | --------------------------------------------------- | --------------------- |
| `Tab`             | Moves to the next header, or into an expanded panel | The platform          |
| `Enter` / `Space` | Toggles the focused section                         | The native `<button>` |
| `↓`               | Next header, wrapping                               | `AalAccordion`        |
| `↑`               | Previous header, wrapping                           | `AalAccordion`        |
| `Home` / `End`    | First / last header                                 | `AalAccordion`        |

Arrow and `Home`/`End` support is **optional** in the APG and is implemented
because PRD §9.9 lists it: without it, reaching the fourth header from the
first means tabbing through every control inside the three expanded panels in
between.

**Those keys are claimed only when focus is on a header.** Inside a panel they
belong to the content — swallowing `Home` while someone is editing a text field
would be its own defect — so the handler bails unless the event came from a
trigger.

## Focus behaviour

| Moment     | Behaviour                                                                             |
| ---------- | ------------------------------------------------------------------------------------- |
| Tab order  | **Every header is its own tab stop.** Standard document order, not a roving tabindex. |
| Expanding  | Focus stays on the trigger. The user asked to reveal content, not to jump into it.    |
| Collapsing | Focus stays on the trigger, which is still there.                                     |
| Focus ring | Inset, not outset — see below.                                                        |

**Why standard tab order.** The opposite choice from `AalTabs`, deliberately.
Tab panels are alternative views of one widget; accordion sections are
independent regions that can all be open at once. A screen-reader user expects
to reach each heading the way they reach any other heading on the page.

**Why the focus ring is inset.** Triggers sit flush against each other, so an
outset ring is clipped by the neighbouring section and the user sees only part
of the indicator — an SC 2.4.7 failure that appears on the middle sections and
never on the one you test first.

## Open policy

`multiple` defaults to **true**. Opening one section closing another moves
content the user did not ask to move, often content they were midway through
reading or filling in. The APG permits both; the surprising behaviour should be
the one you opt into.

With `multiple="false"`, the open section **can still be collapsed**. The APG
mentions marking the open header `aria-disabled` so one section is always open;
AAL does not, because a control that silently refuses to do the thing it
advertises is worse than an accordion with everything shut.

## Hidden means hidden — but the content stays

A collapsed panel carries the **`hidden` attribute**, which removes it from the
accessibility tree. `visibility: hidden` and `height: 0` do not: the content
stays readable in browse mode, so a screen-reader user reads a panel the
trigger calls collapsed.

**The panel stays in the DOM.** An accordion section very often holds a
part-completed form, and destroying it because the user collapsed the section
to look at another one is a real failure and a much less obvious one than a
visible panel. This matches `AalTabs` for the same reason.

`AalDisclosure` removes its panel instead. That is defensible for a single
"show more" detail, but it is an inconsistency in the library worth resolving
deliberately rather than leaving to chance.

## Success criteria covered

1.3.1 · 2.1.1 · 2.4.3 · 2.4.6 · 2.4.7 · 2.5.8 · 4.1.2

## Verification

| Check                                    | Where                                             | Status                                                                                              |
| ---------------------------------------- | ------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Headings at the author's level, clamped  | `libs/components/accordion/src/accordion.spec.ts` | PASS                                                                                                |
| Every APG keyboard row                   | component spec                                    | PASS                                                                                                |
| Arrows not intercepted inside a panel    | component spec + E2E                              | PASS                                                                                                |
| Panel content survives collapse          | component spec + E2E                              | PASS                                                                                                |
| Multiple vs single open policy           | component spec                                    | PASS                                                                                                |
| Marker excluded from the accessible name | component spec                                    | PASS                                                                                                |
| axe — 5 documented states                | component spec                                    | PASS                                                                                                |
| Computed accessibility tree, headings    | `e2e/keyboard/accordion.spec.ts`                  | PASS (Chromium)                                                                                     |
| Tab order into an expanded panel         | E2E                                               | PASS (Chromium)                                                                                     |
| Target size ≥ 24px                       | `e2e/a11y/reflow.spec.ts`                         | PASS — **after a fix**; see D-011                                                                   |
| Contrast, all themes                     | `tools/contrast-validator`                        | PASS                                                                                                |
| forced-colors                            | —                                                 | **NOT YET RUN** — no accordion assertions written                                                   |
| Firefox / WebKit                         | —                                                 | **NOT YET RUN** — browsers not installed on this machine                                            |
| RTL                                      | —                                                 | **NOT YET RUN**                                                                                     |
| SSR render + hydration                   | —                                                 | **NOT YET RUN**                                                                                     |
| Text-spacing override, 200% zoom         | —                                                 | **NOT YET RUN**                                                                                     |
| Storybook page                           | —                                                 | **NOT WRITTEN** — SHOULD/COULD component; the eight MUST pages came first                           |
| Bundle budget                            | `tools/bundle-budget`                             | PASS — 3.1 KB of the 6 KB NFR-02 limit, minified + gzipped, with `@aal/*` and `@angular/*` external |
| NVDA + Firefox                           | —                                                 | **NOT YET RUN**                                                                                     |
| VoiceOver + Safari                       | —                                                 | **NOT YET RUN** — no macOS device available                                                         |

Open rows are listed rather than omitted because PRD §18.2 requires reporting
what is actually true. This component is **not** Definition-of-Done complete.
