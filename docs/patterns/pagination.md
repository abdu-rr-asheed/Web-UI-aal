# Pagination — accessibility specification

**Component:** `@aal/components/pagination` · **Status:** implemented, awaiting manual screen-reader verification
**PRD reference:** §9.9 · **APG pattern:** none — a labelled navigation landmark
**Last updated:** 2026-12-25

---

## Element and role

| Aspect              | Specification                                                                                                     |
| ------------------- | ----------------------------------------------------------------------------------------------------------------- |
| **Element**         | `<nav aria-label="Pagination">` containing a list of page links                                                   |
| **Current page**    | `aria-current="page"` on the active entry                                                                         |
| **Page name**       | `aria-label="Page 7"` — the visible text is a bare number, which announces as "7" with no indication of what 7 is |
| **Previous / Next** | Buttons carrying `aria-disabled`, **not** the native `disabled` attribute                                         |
| **Ellipsis**        | `aria-hidden="true"` — a gap marker is decoration, and "ellipsis" read aloud between page numbers is noise        |

## Why `aria-disabled` rather than `disabled`

A natively disabled button is removed from the tab order. On page 1, "Previous"
would simply vanish, so a screen-reader user tabbing through would find the
control missing rather than present-and-unavailable — and would have no way to
learn that they are on the first page from the controls themselves.

`aria-disabled` keeps it discoverable and announces it as dimmed. The click
handler refuses the action.

## Keyboard interaction

| Key     | Result                                                 |
| ------- | ------------------------------------------------------ |
| `Tab`   | Moves through the page controls, each its own tab stop |
| `Enter` | Follows a page link                                    |

**Not a composite widget.** Arrow-key navigation between page numbers would be
wrong here: these are links in a landmark, not a tab list, and binding arrows
would take away the browser's own caret navigation for no gain.

## Announcement on page change — SC 4.1.3

Changing page is a navigation, and the consumer owns what happens next. The
component announces the new page politely; it does **not** move focus, because
focus belongs wherever the consumer's routing puts it, and stealing it would
break a flow this component cannot see.

## Target size — SC 2.5.8

Each page control is at least `--aal-target-min` (24 px) square, with
`--aal-target-comfortable` applied where space allows. Verified at 320 px —
the reflow suite asserts that pagination **wraps** rather than becoming a
horizontal scroller, which is where small targets usually appear.

## SC covered

1.3.1 · 2.1.1 · 2.4.3 · 2.4.7 · 2.4.8 · 2.5.8 · 4.1.2 · **4.1.3**

## Verification status

| Check                                                     | Where                                                  | Result                                  |
| --------------------------------------------------------- | ------------------------------------------------------ | --------------------------------------- |
| Named navigation landmark                                 | `libs/components/pagination/src/*.spec.ts`             | PASS                                    |
| `aria-current="page"` on the active entry                 | component spec                                         | PASS                                    |
| Page links named "Page N", not bare numbers               | component spec                                         | PASS                                    |
| `aria-disabled` rather than native `disabled` at the ends | component spec                                         | PASS                                    |
| Ellipsis hidden from the tree                             | component spec                                         | PASS                                    |
| axe, every documented state                               | component spec                                         | PASS                                    |
| Wraps rather than scrolling at 320 px                     | `e2e/a11y/reflow.spec.ts`                              | PASS (Chromium)                         |
| forced-colors — current page keeps a real border          | `e2e/forced-colors/navigation.spec.ts`                 | PASS (Chromium)                         |
| RTL                                                       | `e2e/rtl/mirroring.spec.ts`                            | PASS (Chromium)                         |
| Text-spacing, 200% zoom                                   | `e2e/text-spacing/adaptation.spec.ts`                  | PASS (Chromium)                         |
| Contrast, all themes                                      | `tools/contrast-validator`                             | PASS — 120/120 across 3 themes          |
| Bundle budget                                             | `tools/bundle-budget`                                  | PASS — 2.3 KB of the 6 KB limit         |
| Storybook page                                            | `libs/components/pagination/src/pagination.stories.ts` | PASS                                    |
| SSR render + hydration                                    | lint rules + id determinism                            | **PARTIAL** — nothing server-rendered   |
| NVDA + Firefox                                            | `docs/sr-scripts/pagination.md`                        | **NOT RUN**                             |
| VoiceOver + Safari                                        | `docs/sr-scripts/pagination.md`                        | **NOT RUN** — no macOS device available |
