# Native Select — accessibility specification

**Component:** `@aal/components/select` → `<aal-native-select>` · **Status:** implemented
**PRD reference:** §9.4 · **APG pattern:** none — a native `<select>`
**Last updated:** 2026-12-25

---

## This is the recommended default

PRD §9.4 names the native variant as the documented default recommendation,
and `docs/patterns/select.md` opens by saying so. It gets a specification of
its own because "use the native one" is advice nobody follows if the custom
one is the only thing documented.

A native `<select>` has advantages no custom listbox reproduces:

- The **mobile picker** — a full-screen wheel on iOS, a dialog on Android,
  both of which the platform makes accessible and neither of which a `<div>`
  listbox can imitate.
- The platform **keyboard model**, including behaviours users already know,
  such as type-ahead while closed.
- **Screen-reader behaviour tuned over decades**, including announcements that
  differ per AT and are tested by its vendor rather than by us.
- It cannot be got wrong. There is no `aria-activedescendant` to resolve, no
  focus to keep on a trigger, no popup to position.

Choose `<aal-select>` only for multi-select or rich option content.

## Element and role

| Aspect                  | Specification                                                                                              |
| ----------------------- | ---------------------------------------------------------------------------------------------------------- |
| **Element**             | Native `<select>` with `<option>` children                                                                 |
| **Name**                | A real `<label for>` — unlike `AalSelect`, whose trigger is a button and therefore needs `aria-labelledby` |
| **Description**         | `aria-describedby` → hint, then error                                                                      |
| **Invalid**             | `aria-invalid` once there is an error **and** `touched`                                                    |
| **Required**            | `aria-required`                                                                                            |
| **Unavailable options** | native `disabled` on the `<option>`                                                                        |

## Keyboard interaction

Entirely the platform's. No key is intercepted, and the model differs between
operating systems **by design** — a Windows user and a macOS user each get the
behaviour they already know, which is the central argument for using it.

## Placeholder option

Rendered as a `disabled` `<option>` with an empty value, selected by default.
Disabled rather than merely first, so the user cannot submit "Select an
option" as an answer — and present rather than absent, so the control has a
visible state before a choice is made.

## Why a disabled option is right here, and wrong in pagination

`docs/patterns/pagination.md` argues against the native `disabled` attribute
because it removes a control from the tab order. The two are not in conflict:
an `<option>` is not a tab stop in the first place. Disabling it removes it
from the _choices_ while leaving it announced as part of the list, which is
exactly the intent.

## SC covered

1.3.1 · 1.4.3 · 2.1.1 · 2.4.7 · 2.5.8 · 3.3.1 · 3.3.2 · 4.1.2

## Verification status

| Check                                                 | Where                                           | Result                                  |
| ----------------------------------------------------- | ----------------------------------------------- | --------------------------------------- |
| A real `<select>` with an associated label            | `e2e/keyboard/select.spec.ts`                   | PASS                                    |
| Options exposed to the accessibility tree             | e2e                                             | PASS                                    |
| Unavailable option marked disabled rather than hidden | e2e                                             | PASS                                    |
| Error association once touched                        | `libs/components/select/src/select.spec.ts`     | PASS                                    |
| axe, every documented state                           | component spec                                  | PASS                                    |
| forced-colors — keeps a border                        | `e2e/forced-colors/forms-and-overlays.spec.ts`  | PASS (Chromium)                         |
| Reflow at 320 px                                      | `e2e/a11y/forms-reflow.spec.ts`                 | PASS (Chromium)                         |
| Text-spacing, 200% zoom                               | `e2e/text-spacing/adaptation.spec.ts`           | PASS (Chromium)                         |
| RTL                                                   | `e2e/rtl/mirroring.spec.ts`                     | PASS (Chromium)                         |
| Contrast, all themes                                  | `tools/contrast-validator`                      | PASS — 120/120 across 3 themes          |
| Bundle budget                                         | shares the `@aal/components/select` entry point | PASS — 4.8 KB of 6 KB combined          |
| Storybook page                                        | `libs/components/select/src/select.stories.ts`  | PASS — three native stories             |
| SSR render + hydration                                | lint rules + id determinism                     | **PARTIAL** — nothing server-rendered   |
| NVDA + Firefox                                        | `docs/sr-scripts/native-select.md`              | **NOT RUN**                             |
| VoiceOver + Safari                                    | `docs/sr-scripts/native-select.md`              | **NOT RUN** — no macOS device available |
