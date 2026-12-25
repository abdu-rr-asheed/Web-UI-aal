# Visually Hidden — accessibility specification

**Component:** `@aal/components/visually-hidden` · **Status:** implemented
**PRD reference:** §9.9 · **APG pattern:** none — a CSS technique
**Last updated:** 2026-12-25

---

## What it is

Content present in the accessibility tree and absent from the screen. It is
the smallest component in the library and the one most often reimplemented
wrongly, because the obvious ways of hiding something all remove it from the
tree as well.

| Technique              | Visible | In the accessibility tree | Focusable                 |
| ---------------------- | ------- | ------------------------- | ------------------------- |
| `display: none`        | no      | **no**                    | no                        |
| `visibility: hidden`   | no      | **no**                    | no                        |
| `hidden` attribute     | no      | **no**                    | no                        |
| `aria-hidden="true"`   | yes     | **no**                    | **yes — the worst case**  |
| `opacity: 0`           | no      | yes                       | yes — but occupies layout |
| **the clip technique** | no      | **yes**                   | yes                       |

`aria-hidden="true"` on a focusable element is the genuinely dangerous row: the
element can still be reached by `Tab` while being absent from the tree, so a
screen-reader user lands on something that announces nothing at all.

## The technique

```css
.aal-visually-hidden {
  position: absolute;
  inline-size: 1px;
  block-size: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}
```

`white-space: nowrap` is not decoration: without it, a 1px-wide box wraps every
word onto its own line, and some screen readers read the result character by
character.

## The focusable variant

`focusable` makes the content visible when anything inside it receives focus —
the skip-link case. Implemented with `:focus-within` rather than `:focus`, so
focus on a descendant reveals it too.

## Where it is used internally

Not a convenience. Each of these is a specific accessibility requirement:

- `(required)` beside a required field's asterisk — several screen readers do
  not announce punctuation at all (AR-13)
- `(opens in a new tab)` on `AalLink`
- `, press Delete to close` on a closeable tab — an icon alone tells a
  screen-reader user nothing about which key to press
- The accessible name of a table's select-all checkbox

## When NOT to use it

To hide something from sighted users that they need. Visually hidden text is
read aloud, so it is a channel _to_ assistive technology, not a way of hiding
information from everyone else — and using it that way produces interfaces
where the screen-reader experience is more informative than the visual one,
which is its own accessibility failure.

## SC covered

1.3.1 · 4.1.2

## Verification status

| Check                                           | Where                                                            | Result                                  |
| ----------------------------------------------- | ---------------------------------------------------------------- | --------------------------------------- |
| Content stays in the accessibility tree         | `libs/components/src/lib/a11y-harness.spec.ts`                   | PASS                                    |
| Focusable variant becomes visible on focus      | component spec                                                   | PASS                                    |
| Used correctly by Link, Tabs, Table, Text Field | each component's spec                                            | PASS                                    |
| Contrast, all themes                            | `tools/contrast-validator`                                       | PASS — 120/120 across 3 themes          |
| forced-colors                                   | `e2e/forced-colors/`                                             | PASS (Chromium)                         |
| Bundle budget                                   | `tools/bundle-budget`                                            | PASS — 0.8 KB, the smallest entry point |
| Storybook page                                  | `libs/components/visually-hidden/src/visually-hidden.stories.ts` | PASS                                    |
| NVDA + Firefox                                  | `docs/sr-scripts/visually-hidden.md`                             | **NOT RUN**                             |
| VoiceOver + Safari                              | `docs/sr-scripts/visually-hidden.md`                             | **NOT RUN** — no macOS device available |

Reflow, RTL and text-spacing rows are omitted rather than marked: the component
renders no visible box, so they are not applicable rather than untested.
