# Breadcrumb — accessibility specification

**Component:** `@aal/components/breadcrumb` · **Status:** implemented, awaiting manual screen-reader verification
**PRD reference:** §9.9 · **APG pattern:** [Breadcrumb](https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/)
**APG source read:** 2026-12-25
**Last updated:** 2026-12-25

---

## A four-bullet pattern

APG's Breadcrumb has no keyboard table (**"Not applicable."**), no focus rules,
and four requirements in total. Reported at its actual size rather than padded
to look like the others.

| Requirement                                                           | Qualifier                 |
| --------------------------------------------------------------------- | ------------------------- |
| The trail is contained within a **navigation landmark**               | required                  |
| The landmark is labelled via `aria-label` or `aria-labelledby`        | required                  |
| The link to the current page has `aria-current="page"`                | required                  |
| If the current page is **not** a link, `aria-current` is **optional** | the page's only qualifier |

## Element and role

| Aspect           | Specification                                          | Source                                                   |
| ---------------- | ------------------------------------------------------ | -------------------------------------------------------- |
| **Landmark**     | `<nav aria-label="Breadcrumb">`                        | pattern                                                  |
| **List**         | `<ol>` — hierarchical order, announced with a count    | **example only**; the pattern page never mentions `<ol>` |
| **Current page** | a `<span>`, not a link, carrying `aria-current="page"` | AAL                                                      |
| **Separators**   | **Pure CSS.** No separator element is rendered at all  | AAL, matching the example's intent                       |

### The current page is not a link

A link to the page you are already on is a navigation that does nothing. AAL
renders it as a `<span>`, which puts it under APG's fourth bullet — where
`aria-current` is **optional**.

AAL applies it anyway. Announcing "current page" is the whole value of the
component for a screen-reader user, and the attribute costs nothing. Recorded
as deliberate rather than required, because the spec should not imply APG
demands it.

### Separators are drawn, not written

No `›` element exists in the DOM. The example's rationale applies directly:
separators are added with CSS "so screen readers don't announce them… this
prevents redundant verbosity, since the `nav` label already conveys the
breadcrumb structure."

> A code comment in `breadcrumb.ts` previously claimed the separators "carry
> `aria-hidden`". They carry nothing, because they do not exist as elements.
> Corrected 2026-12-25 — the same class of documentation-describing-absent-code
> as the five PRD rows in §9.9a.

## Keyboard interaction

**None.** APG: "Not applicable." Native link behaviour throughout.

PRD §9.9 listed `Tab`, which is not wrong but is not what APG says; corrected
to match.

## SC covered

1.3.1 · **2.4.4** · 2.4.7 · 2.5.8 · 4.1.2

> **SC 2.4.8 Location is deliberately absent**, though PRD §9.9 listed it.
> 2.4.8 is **Level AAA** and is not in Appendix B — the identical error class
> already corrected for SC 2.3.3 in §9.5 and now recorded in §9.9a. A
> breadcrumb is the canonical _technique_ for satisfying 2.4.8, which is
> probably how it got there; the criterion is still out of scope.

---

## Verification status

| Check                                         | Where                                                              | Result                                  |
| --------------------------------------------- | ------------------------------------------------------------------ | --------------------------------------- |
| Named navigation landmark                     | `libs/components/breadcrumb/src/*.spec.ts` or `navigation.spec.ts` | PASS                                    |
| Ordered list structure                        | component spec                                                     | PASS                                    |
| `aria-current="page"` on the last entry       | component spec                                                     | PASS                                    |
| Current page is not a link                    | component spec                                                     | PASS                                    |
| Separators absent from the accessibility tree | component spec                                                     | PASS                                    |
| axe                                           | component spec                                                     | PASS                                    |
| Contrast, all themes                          | `tools/contrast-validator`                                         | PASS — 120/120 across 3 themes          |
| forced-colors · reflow · RTL · text-spacing   | `e2e/`                                                             | PASS (Chromium)                         |
| Bundle budget                                 | `tools/bundle-budget`                                              | PASS — 1.2 KB of the 6 KB limit         |
| Storybook page                                | `libs/components/breadcrumb/src/breadcrumb.stories.ts`             | PASS                                    |
| SSR render + hydration                        | lint rules + id determinism                                        | **PARTIAL**                             |
| NVDA + Firefox                                | `docs/sr-scripts/breadcrumb.md`                                    | **NOT RUN**                             |
| VoiceOver + Safari                            | `docs/sr-scripts/breadcrumb.md`                                    | **NOT RUN** — no macOS device available |
