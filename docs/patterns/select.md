# Select / Listbox — accessibility specification

**Component:** `@aal/components/select` — `AalSelect`, `AalNativeSelect`
**Status:** implemented, with unresolved divergences from the APG — see below
**PRD reference:** §9.4 · **Decision records:** [ADR-0012](../decisions/ADR-0012-apg-example-is-normative-where-it-contradicts-the-pattern.md), [ADR-0004](../decisions/ADR-0004-inline-dialog-rather-than-cdk-overlay-or-native-dialog.md) · **APG patterns:** [Listbox](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/), [Combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/), [Select-Only Combobox example](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-select-only/)
**APG source read:** 2026-12-24
**Last updated:** 2026-12-24

---

## Read this before using `AalSelect`

**A native `<select>` is usually the better choice.** It gets the mobile
picker, the platform's own keyboard model, and screen-reader behaviour tuned
over decades — none of which a custom widget fully reproduces.
`<aal-native-select>` ships alongside this component and is the documented
default.

`AalSelect` exists for what native cannot do: multi-select that is actually
usable, option grouping with rich content, and consistent styling across
platforms. If none of those apply, use the native one.

This document has more open divergences than any other component spec in the
library. That is not incidental — it is what happens when you re-implement a
control the platform already provides.

## Which source is normative?

This matters more here than anywhere else, because **the APG pattern pages and
the APG's own select-only example disagree on several keys.** Three examples:

|                                                                    | Pattern says                                       | Example says                                                        |
| ------------------------------------------------------------------ | -------------------------------------------------- | ------------------------------------------------------------------- |
| Collapsed `↑`                                                      | Focus the **last** element in the popup (optional) | Open and move visual focus to the **first** option                  |
| Open `↓`/`↑`                                                       | Move visual focus **and select**                   | Move visual focus only; value changes on `Enter`/`Space`/`Tab`/blur |
| `Space`, `Home`, `End`, `Tab`, `PageUp`, `PageDown` collapsed/open | Not defined for a non-editable combobox            | Fully specified                                                     |

**AAL follows the example where they disagree.** That is now
[ADR-0012](../decisions/ADR-0012-apg-example-is-normative-where-it-contradicts-the-pattern.md)
rather than habit, and it is what authorised the three keyboard changes made
on 2026-12-23. The ADR also records the cost: the APG labels its examples
illustrative, so this elevates a non-normative artefact over a normative one.

Rows below are marked `pattern`, `example` or `AAL` for their source.

## Element and role

| Aspect                 | Specification                                                                                                                                                                                                                                                                                                               |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Trigger**            | `<button type="button" role="combobox">`. APG's example uses `<div role="combobox" tabindex="0">`; APG does not require an `<input>`, so this is not a violation — but `role="combobox"` _does_ override the native button role in the tree, and no manual screen-reader result yet confirms the two are equivalent (D-11). |
| **Popup**              | `<ul role="listbox">` with `<li role="option">`, rendered **inline** below the trigger.                                                                                                                                                                                                                                     |
| **Options**            | Not focusable, no key handlers. Keyboard interaction lives entirely on the trigger.                                                                                                                                                                                                                                         |
| **Trigger attributes** | `aria-expanded`, `aria-controls`, `aria-haspopup="listbox"`, `aria-activedescendant` when open, `aria-required`, `aria-invalid`.                                                                                                                                                                                            |
| **Option attributes**  | `aria-selected`, `aria-disabled`.                                                                                                                                                                                                                                                                                           |

### Why inline rather than a CDK overlay

An overlay portal moves the list out of the trigger's DOM subtree, which
breaks the implicit relationship browsers use to keep `aria-activedescendant`
working reliably, and makes SC 2.4.11 harder to guarantee. Inline positioning
below the trigger cannot cover it.

**PRD §9.4 specifies a CDK overlay with a flexible position strategy.** The
shipped component rejects it, and `@angular/cdk/overlay` is imported nowhere in
the library. Recorded in [ADR-0004](../decisions/ADR-0004-inline-dialog-rather-than-cdk-overlay-or-native-dialog.md)
on 2026-12-23; §9.4 still needs amending to match.

### `aria-haspopup="listbox"` is redundant

APG states it is not needed for a listbox popup, because `role="combobox"`
implies it; the example omits it. AAL sets it and PRD §9.4 lists it as part of
the contract. Harmless, but it is noise in the tree and it is not sourced.

## Accessible name

The label is a `<span>`, not a `<label>`. The trigger is a `<button>`, and
`for` cannot point at a button — a `<label>` here would label nothing and
clicking it would do nothing. The trigger uses `aria-labelledby` instead.

> **Unresolved.** `aria-labelledby` is set to `"{labelId} {triggerId}"` — it
> includes the **trigger's own id**, so the current value is folded into the
> accessible _name_, and the name changes whenever the value changes. This is
> a recognised technique for select-only comboboxes, and it is also exactly
> what SC 2.5.3 Label in Name and SC 4.1.2 are sensitive to. It is flagged
> here and **not yet verified** against a computed name on any engine (D-10).

## Keyboard — collapsed

| Key                  | Result                                                                           | Source              | Status                                                                                                                                            |
| -------------------- | -------------------------------------------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Enter`              | Opens the listbox.                                                               | example             | implemented                                                                                                                                       |
| `Space`              | Opens the listbox.                                                               | example             | implemented                                                                                                                                       |
| `↓`                  | Opens the listbox without moving DOM focus or changing selection.                | example             | implemented                                                                                                                                       |
| `↑`                  | Opens, moving visual focus to the first option.                                  | example             | implemented (lands on the selected option — a third behaviour, see D-1)                                                                           |
| `Alt+↓`              | Opens without moving focus.                                                      | pattern, _optional_ | works incidentally — `altKey` is never inspected, so it falls through to the `↓` row                                                              |
| `Home`               | Opens the listbox at the first option.                                           | example             | **FIXED 2026-12-23** (D-5, ADR-0012) — previously selected the first option silently, with the popup shut                                         |
| `End`                | Opens the listbox at the last option.                                            | example             | **FIXED 2026-12-23** (D-5, ADR-0012)                                                                                                              |
| printable characters | Opens the listbox and moves visual focus to the first match.                     | example             | **FIXED 2026-12-23** (D-6, ADR-0012) — previously selected without opening, under a code comment citing "APG behaviour" that no APG page supports |
| `Tab`                | The combobox is in the tab sequence; the popup and its descendants are excluded. | pattern             | implemented                                                                                                                                       |

## Keyboard — open

| Key                   | Result                                                                                                       | Source                                                                   | Status                                                                                                                                                                |
| --------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `↓` / `↑`             | Move visual focus to the next/previous option. **No wrap** — focus stays on the last/first. Value unchanged. | example                                                                  | implemented — skips disabled options                                                                                                                                  |
| `Home` / `End`        | Move visual focus to the first / last option.                                                                | example                                                                  | implemented                                                                                                                                                           |
| `PageDown` / `PageUp` | Move visual focus by 10 options.                                                                             | **example only** — the pattern defines Page keys only for a _grid_ popup | implemented                                                                                                                                                           |
| `Enter`               | Sets the value to the focused option, closes, returns visual focus to the trigger.                           | example                                                                  | implemented                                                                                                                                                           |
| `Space`               | As `Enter`.                                                                                                  | **example only**                                                         | implemented                                                                                                                                                           |
| `Tab`                 | Sets the value, closes, moves focus to the next element.                                                     | **example only**                                                         | implemented — focus is deliberately **not** returned to the trigger: the user asked to leave, and pulling focus back would trap them in the control they are escaping |
| `Escape`              | Closes without changing the value, visual focus back on the trigger.                                         | pattern + example                                                        | implemented                                                                                                                                                           |
| printable characters  | Typeahead to the first match, 500 ms window.                                                                 | example                                                                  | implemented                                                                                                                                                           |
| `Alt+↑`               | Commits the active option, closes, returns visual focus to the trigger.                                      | pattern (_optional_) + example                                           | **FIXED 2026-12-23** (D-4, ADR-0012) — `commitIntent` now runs before movement and inspects `altKey`                                                                  |

## Keyboard — multi-select

| Key                                  | Result                                                    | Source                      | Status                                                                        |
| ------------------------------------ | --------------------------------------------------------- | --------------------------- | ----------------------------------------------------------------------------- |
| `Space` / `Enter`                    | Toggles the focused option.                               | listbox pattern             | implemented                                                                   |
| `Shift+↓` / `Shift+↑`                | **APG: move focus to and _toggle_** that one option.      | listbox pattern, _optional_ | **DIFFERENT** — AAL performs a union range-select that never deselects (D-13) |
| `Ctrl+A`                             | Selects all options.                                      | listbox pattern, _optional_ | implemented — does not unselect-all when all are selected                     |
| `Shift+Space`                        | Select contiguous range from the last selection to focus. | _optional_                  | **not implemented** — deliberate omission                                     |
| `Ctrl+Shift+Home` / `Ctrl+Shift+End` | Select from focus to the first / last option.             | _optional_                  | **not implemented** — deliberate omission                                     |

## Focus

| Question                              | Answer                                                                                                                                                                                                                                                          |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| What holds DOM focus while open?      | **The trigger. Always.**                                                                                                                                                                                                                                        |
| How is the active option indicated?   | `aria-activedescendant` on the trigger.                                                                                                                                                                                                                         |
| Why not move DOM focus into the list? | A screen reader then announces the option as a _focus_ change as well as a selection change — browsers announce it twice.                                                                                                                                       |
| Scrolling the active option into view | **AAL's responsibility.** Browsers do not manage visibility of an `aria-activedescendant` target the way they do for real focus, so a sighted keyboard user would otherwise arrow into content they cannot see. APG calls this essential for users who magnify. |
| Focus on close                        | Returned to the trigger — except after `Tab`, which deliberately moves on.                                                                                                                                                                                      |

Note what "focus" means in every row above: the APG example is explicit that
its keyboard tables refer to the **visual focus indicator**, not DOM focus.

## SC 2.4.11 — Focus Not Obscured

Focus stays on the trigger while the list is open, so a popup overlapping the
trigger would hide the focused element. The listbox is positioned entirely
below the trigger, and `e2e/keyboard/select.spec.ts` asserts the geometry
rather than trusting the CSS.

## Announcements

| Event                | Politeness | Text                                                  |
| -------------------- | ---------- | ----------------------------------------------------- |
| Single-select commit | polite     | `"{option} selected"`                                 |
| Multi-select toggle  | polite     | `"{option} selected/deselected. {n} of {m} selected"` |
| Range or select-all  | polite     | `"{n} of {m} selected"`                               |

A count alone does not say which option moved; a name alone does not say where
you are. Multi-select announces both.

## SC covered

1.3.1 · 1.4.3 · 1.4.11 · 1.4.13 · 2.1.1 · **2.1.2** · 2.1.4 · 2.4.3 · 2.4.7 ·
**2.4.11** · **2.5.8** · 3.2.2 · 4.1.2 · 4.1.3

Bold are new in WCAG 2.2. All cross-checked against PRD Appendix B. Two are
additions to §9.4's list:

- **2.1.4 Character Key Shortcuts** — typeahead is single-character. It
  qualifies under the "active only on focus" exception, which is worth stating
  rather than leaving implicit.
- **3.2.2 On Input** — D-5 and D-6 change the control's value on a keypress
  with no popup visible and no other indication. That is precisely the
  criterion that governs whether such a change is acceptable.

---

## Divergences

### Within the APG itself

| ID      | Divergence                                                                                                                                                                                                    |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **D-1** | Collapsed `↑`: the pattern focuses the **last** popup element (optional); the example focuses the **first** option. AAL does a third thing — opens on the selected option.                                    |
| **D-2** | `Space`, `Home`, `End`, `Tab`, `PageUp`, `PageDown` exist **only in the example**. The pattern defines none of them for a non-editable combobox. Everything AAL implements here is example-sourced.           |
| **D-3** | Selection-follows-focus in the popup: the pattern says `↓`/`↑` move **and select**; the example explicitly does not change the value until `Enter`/`Space`/`Tab`/blur. Incompatible. AAL follows the example. |

### AAL against the APG

| ID       | Severity                        | Divergence                                                                                                                                                                                                                                                                                                                                                                                                            |
| -------- | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **D-5**  | ~~High~~ **FIXED 2026-12-23**   | Collapsed `Home`/`End` returned a `select` intent — they changed the value silently with the popup shut, which was also an SC 3.2.2 question. Both now open the listbox and move visual focus (ADR-0012).                                                                                                                                                                                                             |
| **D-6**  | ~~High~~ **FIXED 2026-12-23**   | Collapsed printable characters likewise selected rather than moved focus, under a code comment asserting "APG behaviour" that no APG page supports. Typing now opens the listbox at the match (ADR-0012).                                                                                                                                                                                                             |
| **D-7**  | **High**                        | `aria-multiselectable="true"` on a listbox owned by a `role="combobox"` trigger **has no APG sanction at all.** The combobox pattern is single-select; the multi-select keyboard model AAL implements comes from the _listbox_ pattern, which assumes DOM focus inside the list and no combobox wrapper. This combination is described nowhere in the APG, and it is the largest unsourced claim in the current spec. |
| **D-4**  | ~~Medium~~ **FIXED 2026-12-23** | `Alt+↑` while open was unimplemented and fell through to a plain `↑`. `commitIntent` now runs before movement and inspects `altKey` (ADR-0012).                                                                                                                                                                                                                                                                       |
| **D-10** | Medium                          | `aria-labelledby` is self-referential, folding the value into the name. Unverified.                                                                                                                                                                                                                                                                                                                                   |
| **D-13** | Medium                          | `Shift+↓`/`Shift+↑` do a union range-select; APG says move-and-toggle. Same key, different behaviour.                                                                                                                                                                                                                                                                                                                 |
| **D-8**  | Low                             | APG recommends `aria-selected` for single-select and **`aria-checked` for multi-select**, applied consistently across an app. AAL uses `aria-selected` in both modes — contradicting a recommendation without a recorded reason.                                                                                                                                                                                      |
| **D-9**  | Low                             | `aria-haspopup="listbox"` is redundant on a `combobox`.                                                                                                                                                                                                                                                                                                                                                               |
| **D-11** | Low                             | `<button role="combobox">` vs the example's `<div role="combobox">`. Not a violation; unverified against a real screen reader.                                                                                                                                                                                                                                                                                        |
| **D-12** | Low                             | `Shift+Space`, `Ctrl+Shift+Home`, `Ctrl+Shift+End` not implemented. All APG-optional, so a documented gap rather than a defect — recorded here rather than silently skipped.                                                                                                                                                                                                                                          |

### AAL against PRD §9.4

| #   | §9.4 says                                                                                           | What ships                                                                                                                                               |
| --- | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **CDK overlay** + flexible position strategy                                                        | Rendered **inline**; CDK deliberately rejected, reasoning only in a template comment. Needs an ADR.                                                      |
| 2   | Option groups via `role="group"` with `aria-label`                                                  | **Not implemented.** No grouping exists in the template — and grouping is one of the three reasons this component exists instead of a native `<select>`. |
| 3   | Keyboard cell lists `Alt+↓`, omits collapsed `Home`/`End`, lists `PageUp`/`PageDown`, omits `Alt+↑` | The cell needs rewriting against the tables above (D-14).                                                                                                |

---

## Verification status

| Check                                                     | Where                                                                              | Result                                                                                                                                                                                                 |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `↓` opens the listbox                                     | `e2e/keyboard/select.spec.ts`                                                      | PASS                                                                                                                                                                                                   |
| `Enter` opens                                             | e2e                                                                                | PASS                                                                                                                                                                                                   |
| DOM focus never enters the popup                          | e2e                                                                                | PASS                                                                                                                                                                                                   |
| `aria-activedescendant` resolves to a real option         | e2e                                                                                | PASS                                                                                                                                                                                                   |
| Active option moves with arrows                           | e2e                                                                                | PASS                                                                                                                                                                                                   |
| Listbox positioned entirely below the trigger (SC 2.4.11) | e2e                                                                                | PASS — geometry asserted, not CSS                                                                                                                                                                      |
| `Escape` closes without committing, returns focus         | e2e                                                                                | PASS                                                                                                                                                                                                   |
| Component states, axe                                     | `libs/components/select/src/select.spec.ts`                                        | PASS                                                                                                                                                                                                   |
| Listbox state machine                                     | `libs/primitives/listbox/src/listbox.spec.ts`                                      | PASS                                                                                                                                                                                                   |
| Contrast, all themes                                      | `tools/contrast-validator`                                                         | PASS — 120/120 across 3 themes                                                                                                                                                                         |
| Cross-engine a11y tree                                    | e2e, Chromium + Firefox + WebKit in CI                                             | PASS                                                                                                                                                                                                   |
| Collapsed `Home`/`End` open the listbox                   | `libs/primitives/listbox/src/listbox.spec.ts` + `e2e/keyboard/select.spec.ts`      | PASS — fixed 2026-12-23                                                                                                                                                                                |
| Collapsed typing opens at the match                       | primitive spec + e2e                                                               | PASS — fixed 2026-12-23                                                                                                                                                                                |
| `Alt+↑` commits and closes                                | primitive spec + e2e                                                               | PASS — fixed 2026-12-23                                                                                                                                                                                |
| **Single-select `AalSelect`, end to end**                 | —                                                                                  | **NO COVERAGE** — the docs app ships one `<aal-select>` and it is `[multiple]="true"`, so every e2e test exercises the multi-select path. Single-select is the documented primary use.                 |
| **Multi-select under a combobox trigger**                 | —                                                                                  | **UNSOURCED** — D-7, no APG basis                                                                                                                                                                      |
| **Computed accessible name of the trigger**               | —                                                                                  | **NOT VERIFIED** — D-10                                                                                                                                                                                |
| **Option grouping**                                       | —                                                                                  | **NOT IMPLEMENTED** — PRD §9.4 divergence 2                                                                                                                                                            |
| `Shift+↓`/`Shift+↑` against APG semantics                 | —                                                                                  | **DIFFERENT BY DESIGN** — D-13, undocumented until now                                                                                                                                                 |
| forced-colors                                             | `e2e/forced-colors/`                                                               | PASS (Chromium) — Playwright emulates forced colours nowhere else                                                                                                                                      |
| Reflow at 320 px                                          | `e2e/a11y/`                                                                        | PASS (Chromium)                                                                                                                                                                                        |
| RTL                                                       | `e2e/rtl/mirroring.spec.ts`                                                        | PASS (Chromium) — arrow inversion, mirroring, no overflow, components operable                                                                                                                         |
| SSR render + hydration                                    | `eslint.config.js` (SSR-safety rules) + `libs/a11y-core/src/lib/a11y-core.spec.ts` | **PARTIAL** — browser globals are now a lint error and id generation is proven deterministic across fresh injectors, but no component has ever been rendered by `platform-server`. See the note below. |
| Text-spacing override, 200% zoom                          | `e2e/text-spacing/adaptation.spec.ts`                                              | PASS (Chromium) — SC 1.4.12 overrides and 200% root size applied together, at a 640px viewport                                                                                                         |
| `AalNativeSelect`                                         | —                                                                                  | **NOT SEPARATELY SPECIFIED** — it is the documented default recommendation and has no spec of its own                                                                                                  |
| Storybook page                                            | `libs/components/select/src/select.stories.ts`                                     | PASS — one story per documented state, so addon-a11y audits each                                                                                                                                       |
| Bundle budget                                             | `tools/bundle-budget`                                                              | PASS — 4.8 KB of the 6 KB NFR-02 limit, minified + gzipped, with `@aal/*` and `@angular/*` external                                                                                                    |
| NVDA + Firefox                                            | —                                                                                  | **NOT RUN**                                                                                                                                                                                            |
| VoiceOver + Safari                                        | —                                                                                  | **NOT RUN** — no macOS device available                                                                                                                                                                |

This component is **not** Definition-of-Done complete, and it has three

> **On the SSR row.** The Definition of Done asks for a server render and a
> clean hydration. Two of the three ways that fails are now closed
> structurally: a direct `document`, `window`, `localStorage` or
> `sessionStorage` reference anywhere in `libs/` is a lint error (the library
> was already clean — nothing had been enforcing it), and `AriaIdService` is
> tested to emit an identical sequence from a fresh injector, which is what
> makes server and client markup agree.
>
> The third is not closed: **no component in this library has ever been
> rendered by `platform-server`.** There is no SSR setup to do it with — no
> `@angular/ssr`, no server entry — and adding a Node server would contradict
> [ADR-0001](../decisions/README.md) ("no runtime backend; static distribution
> only"). Prerendering would satisfy both, and is the right shape for this
> project, but it is infrastructure that does not exist yet rather than a test
> that was not written. Recorded as PARTIAL rather than claimed.
> outright keyboard failures against the APG example plus one unsourced
> structural claim. It is the weakest of the eight MUST components and this
> document is the first place that has been written down.

## ADRs this spec requires

1. **Multi-select under a combobox trigger** (D-7). Either drop `multiple`
   from `AalSelect` and ship multi-select as a standalone listbox with DOM
   focus in the list, or record the deviation with its rationale and its
   screen-reader evidence.
2. **Inline rendering vs the CDK overlay §9.4 specifies.** The SC 2.4.11 and
   `aria-activedescendant` reasoning is good; it needs to be a decision record.
3. **Collapsed-state typing and `Home`/`End`: select silently, or open and move
   visual focus** (D-5, D-6). A genuine trade-off — silent select is faster for
   an expert and is what a native `<select>` does on some platforms, but it
   contradicts the APG example and risks SC 3.2.2. Needs the trade-off written
   down, not a code comment asserting APG support it does not have.
4. **Pattern vs example as the normative source** (D-1, D-2, D-3). One stated
   rule would make every row in this document defensible at once.
5. **`aria-selected` vs `aria-checked` in multi-select** (D-8), applied
   consistently to any future multi-select widget.
