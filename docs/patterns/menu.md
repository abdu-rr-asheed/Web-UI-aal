# Menu Button — accessibility specification

**Component:** `@aal/components/menu` · **Status:** implemented, two divergences from APG open
**PRD reference:** §9.9 · **APG patterns:** [Menu Button](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/), [Menu and Menubar](https://www.w3.org/WAI/ARIA/apg/patterns/menu/)
**APG source read:** 2026-12-25
**Last updated:** 2026-12-25

---

## This is where `role="menu"` is correct

AAL builds site navigation as a Disclosure Navigation Menu, not a menu
([ADR-0005](../decisions/ADR-0005-disclosure-navigation-not-role-menu.md)),
because announcing a list of links as a menu promises arrow-key semantics a
nav bar does not provide.

`AalMenu` is the other case: **actions on the current page**, the File/Edit
kind. Here `role="menu"` is right, and the full keyboard model comes with it.

The variant implemented is the **menu-button menu**: no menubar, no submenus.
That matters for several rows below — `→` and `←` are no-ops here, and APG
says so.

## Keyboard — the trigger

| Key     | APG result                                  | Status                                                          |
| ------- | ------------------------------------------- | --------------------------------------------------------------- |
| `Enter` | Opens the menu, focus on the **first** item | pattern                                                         |
| `Space` | As `Enter`                                  | pattern                                                         |
| `↓`     | Opens, focus on the first item              | pattern marks **optional**; all three examples make it required |
| `↑`     | Opens, focus on the **last** item           | pattern marks **optional**; examples make it required           |

AAL implements all four, following the examples (ADR-0012).

## Keyboard — the open menu

| Key                 | APG result                                                        | Status                                                                                         |
| ------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `↓`                 | Next item, wrapping last → first                                  | examples: required. Pattern: wrapping **optional**                                             |
| `↑`                 | Previous item, wrapping first → last                              | as above                                                                                       |
| `Home`              | First item                                                        | **pattern gates this on "if wrapping is not supported"**; all examples ship it unconditionally |
| `End`               | Last item                                                         | as above                                                                                       |
| printable character | Focus the next item whose label starts with it                    | pattern marks **optional**; examples make it required                                          |
| `Enter`             | Activates the item, closes the menu, focus returns to the trigger | pattern activates and closes; **the focus destination is example-only**                        |
| `Space`             | Activates                                                         | pattern marks **optional**; the _links_ example has it, the _actions_ example does not         |
| `Escape`            | Closes, focus returns to the trigger                              | pattern + examples                                                                             |
| `Tab`               | Leaves the widget and closes all menus                            | **pattern only** — absent from every example table                                             |
| `→` / `←`           | No-op without a menubar or submenus                               | pattern, explicitly                                                                            |

**AAL ships wrapping _and_ unconditional `Home`/`End`** — which the pattern
text gates against and every example endorses. Recorded as an APG internal
inconsistency rather than resolved silently.

## States and properties

| Attribute              | On                 | Note                                                                                                                                                |
| ---------------------- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aria-haspopup="menu"` | trigger            | Pattern permits `menu` or `true`; **all three examples use `true`**. AAL uses `menu`. Permitted; recorded.                                          |
| `aria-expanded`        | trigger            | required                                                                                                                                            |
| `aria-controls`        | trigger            | **"Optional"** in APG. AAL emits it **only while open**; the examples set it statically. A consumer asserting it on a closed menu will not find it. |
| `role="menu"`          | the list           | required                                                                                                                                            |
| `aria-labelledby`      | the list → trigger | required                                                                                                                                            |
| `role="menuitem"`      | items              | required                                                                                                                                            |
| `aria-disabled="true"` | disabled items     | required                                                                                                                                            |

## Focus

DOM focus moves **into** the menu — APG is explicit that authors must do this,
because `Tab` does not enter a menu. Focus returns to the trigger on `Escape`
and on activating an item.

---

## Two open divergences

### 1. Disabled items are skipped; APG says they should be focusable

The primitive filters disabled items out of `enabledIndices()`, so arrows,
`Home`/`End` and type-ahead all step over them.

**APG states that disabled items can receive focus but cannot be activated.**
The difference is not cosmetic: skipping hides the existence of an action from
a screen-reader user entirely, where focusing it announces "dimmed" and tells
them the capability exists and is currently unavailable.

Skipping is faster to operate. Focusing is more informative. By this project's
own rule — when accessibility and convenience conflict, accessibility wins —
APG should be adopted.

> A code comment in `menu.ts` asserted "Disabled items are skipped, **per
> APG**". APG says the opposite. Corrected 2026-12-25; the behaviour itself is
> unchanged because it is a rendered keyboard binding and therefore
> **semver-major** under ADR-0010.

### 2. The active item carries `tabindex="0"`

Both of APG's element-focus examples keep **every** item at `tabindex="-1"`;
`tabindex="0"` is reserved for the first item of a _menubar_, which this
variant does not have.

The effect is an extra document tab stop while the menu is open. Also
semver-major to change.

## Type-ahead is buffered

AAL routes through `TypeaheadService` with a 500 ms window, so typing "se"
matches "Settings". APG's examples describe **single-character** cycling with
no buffer. A superset rather than a conflict, but undocumented until now.

**SC 2.1.4 Character Key Shortcuts does not apply**: the shortcut is live only
while the widget has focus, which is the criterion's own exception. Stated
because it is commonly misapplied.

## SC covered

1.3.1 · 1.4.3 · 1.4.11 · 2.1.1 · **2.1.2** · 2.4.3 · 2.4.7 · **2.4.11** ·
**2.5.8** · 4.1.2

---

## Verification status

| Check                                                        | Where                                                    | Result                                                                          |
| ------------------------------------------------------------ | -------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `aria-haspopup`, `aria-expanded` on the trigger              | `libs/primitives/menu/src/menu.spec.ts` + component spec | PASS                                                                            |
| Opens on `Enter` / `Space` / `↓` / `↑`, correct landing item | primitive spec                                           | PASS                                                                            |
| Arrows wrap; `Home` / `End`                                  | primitive spec                                           | PASS                                                                            |
| Type-ahead, buffered                                         | primitive spec                                           | PASS                                                                            |
| `Escape` closes and returns focus to the trigger             | primitive spec                                           | PASS                                                                            |
| `Tab` closes without returning focus                         | primitive spec                                           | PASS                                                                            |
| axe                                                          | component spec                                           | PASS                                                                            |
| Contrast, all themes                                         | `tools/contrast-validator`                               | PASS — 120/120 across 3 themes                                                  |
| forced-colors · reflow · RTL · text-spacing                  | `e2e/`                                                   | PASS (Chromium)                                                                 |
| Bundle budget                                                | `tools/bundle-budget`                                    | PASS — 2.7 KB of the 6 KB limit                                                 |
| Storybook page                                               | `libs/components/menu/src/menu.stories.ts`               | PASS                                                                            |
| **Disabled items focusable**                                 | —                                                        | **DIVERGES** — AAL skips; APG says focus them                                   |
| **All items `tabindex="-1"`**                                | —                                                        | **DIVERGES** — AAL puts 0 on the active item                                    |
| Keyboard e2e                                                 | —                                                        | **NOT WRITTEN** — no `e2e/keyboard/menu.spec.ts`; the model is unit-tested only |
| SSR render + hydration                                       | lint rules + id determinism                              | **PARTIAL**                                                                     |
| NVDA + Firefox                                               | `docs/sr-scripts/menu.md`                                | **NOT RUN**                                                                     |
| VoiceOver + Safari                                           | `docs/sr-scripts/menu.md`                                | **NOT RUN** — no macOS device available                                         |

## ADRs this spec requires

1. **Disabled menu items: skip or focus.** Recommend adopting APG. Major.
2. **Roving `tabindex="0"` vs all `-1`.** Recommend all `-1`. Major.
3. **Buffered vs single-character type-ahead.** Recommend keeping buffered,
   documented as a superset.
