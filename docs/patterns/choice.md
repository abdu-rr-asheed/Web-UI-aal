# Choice controls — accessibility specification

**Components:** `@aal/components/choice` — `AalCheckbox`, `AalRadioGroup`, `AalSwitch`
**Status:** implemented, awaiting manual screen-reader verification
**PRD reference:** §9.3 · **APG patterns:** [Checkbox](https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/), [Radio Group](https://www.w3.org/WAI/ARIA/apg/patterns/radio/)
**APG source read:** 2026-12-24
**Last updated:** 2026-12-24

---

## Reading the "Implemented by" column

Every APG _example_ for these two patterns builds the control from `<div>`s
with explicit roles. AAL does not: both are native `<input>` elements,
restyled. Each row below is therefore marked:

- **Platform** — the browser already does this. AAL must not re-implement it,
  and must not break it.
- **AAL** — not provided by native HTML; the component is responsible.
- **Platform, with caveat** — nominally native, but engine behaviour diverges
  from the APG text. Every caveat is recorded.

That distinction _is_ the specification. A hidden-but-present native input
keeps `Space` toggling without a keydown handler, the correct role and state
for free, form participation including `name`/`value` submission, and —
decisively — **Windows High Contrast rendering**, because the OS draws real
checkboxes and radios itself. A CSS-only "checkbox" made of borders and a
pseudo-element simply vanishes under `forced-colors: active`, taking the
checked state with it.

Never `display: none`, never `visibility: hidden`, never `appearance: none` on
a `<div>` pretending to be a control. The input is made transparent and left
in place.

---

# Checkbox — `<aal-checkbox>`

## Keyboard interaction

The APG Checkbox **pattern page states exactly one key.** It does not mention
`Enter` anywhere.

| Key     | Result                                     | Status                           | Implemented by      |
| ------- | ------------------------------------------ | -------------------------------- | ------------------- |
| `Space` | Changes the state of the focused checkbox. | pattern                          | **Platform**        |
| `Tab`   | Moves focus to / among the checkboxes.     | **example only**                 | **Platform**        |
| `Enter` | —                                          | _not in the pattern or examples_ | — does not activate |

A checkbox group is **not** a single tab stop. The APG mixed-state example is
explicit that `Tab` moves focus _among_ the checkboxes — each is its own tab
stop. This is the opposite of the radio group below, and the difference is the
single most common thing authors get wrong about the two.

## Element, role and states

| Aspect          | Specification                                                       | Implemented by                        |
| --------------- | ------------------------------------------------------------------- | ------------------------------------- |
| **Element**     | Native `<input type="checkbox">`, retained and restyled             | —                                     |
| **Role**        | Implicit `checkbox`                                                 | Platform                              |
| **Name**        | `<label for>` wrapping projected content                            | AAL                                   |
| **Checked**     | `aria-checked` `true`/`false`                                       | Platform                              |
| **Mixed**       | native `indeterminate` property only — the platform maps it         | **Platform** (D-C4, fixed 2026-12-23) |
| **Description** | `aria-describedby` → hint                                           | AAL                                   |
| **Group**       | `<fieldset>` + `<legend>` maps natively to role `group` with a name | Platform                              |

## Tri-state — what APG asks for, and what ships

APG describes a tri-state checkbox as giving the overall state of a group:
checked if all options are checked, partially checked if some are, unchecked
if none. Activating it checks all; activating it when checked unchecks all.
_Optionally_ — APG's wording is "in some implementations" — a third activation
restores the combination that was checked when it was last partially checked.

Note the APG self-divergence: that restoration is **optional in the pattern
and the documented default in the example**.

**AAL implements none of the cycle.** `indeterminate` is a read-only `input()`,
so the component can _display_ mixed but can never _enter_ it from the
keyboard. Pressing `Space` on an indeterminate native input clears
indeterminate and toggles checked — so the mixed state is parent-controlled
only. This is a documented limitation, not a bug, but it is also not what §9.3
implies. See D-C3.

What the mixed state is _for_ still holds: without `aria-checked="mixed"`, a
partially-selected parent announces as plainly unchecked, telling the user the
opposite of the truth.

---

# Radio Group — `<aal-radio-group>`

## Why the options are data, not projected content

A radio group is not a container of independent controls. It is **one control
with several values**, and its accessibility properties — single tab stop,
arrow-key selection, group name — are properties of the whole. Letting
consumers project arbitrary children invites a group whose members have
mismatched `name` attributes, which silently becomes several one-option groups
that all appear selectable at once.

This is a deliberate exception to PRD §7.11 rule 4.

## Keyboard interaction

Non-toolbar variant. The toolbar variant — where arrow keys move among toolbar
elements and therefore do _not_ change selection — is a real fork in the APG
pattern and is **not shipped**.

| Key                 | Result                                                                                                                             | Status  | Implemented by                            |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------- | ----------------------------------------- |
| `Tab` / `Shift+Tab` | Move focus into and out of the group. Entering: focus goes to the **checked** radio, or to the **first** radio if none is checked. | pattern | **Platform, with caveat** — see below     |
| `Space`             | Checks the focused radio if not already checked.                                                                                   | pattern | Platform                                  |
| `↓` / `→`           | Move to the next radio, uncheck the previous, check the new one. Wraps from last to first.                                         | pattern | **Platform, with caveat** — WebKit clamps |
| `↑` / `←`           | Move to the previous radio, uncheck the previous, check the new one. Wraps from first to last.                                     | pattern | **Platform, with caveat** — WebKit clamps |

### Caveat 1 — WebKit does not wrap

APG requires wrapping at both ends. **Chromium and Firefox wrap; WebKit
clamps.** This is measured, against plain HTML with no AAL code involved, and
recorded as **D-009** in the engine-divergence register.

PRD §9.3 line 1102 states "wraps" unqualified. That is not true on one of the
three engines the Definition of Done requires, and this document states the
measured behaviour rather than the specified one.

The e2e suite handles it with a `browserName` branch rather than by forcing
wrap with a keydown handler. Forcing it would mean re-implementing platform
behaviour that assistive technology already understands — exactly what PRD
§6.3.1 warns against. **D-009 is the measurable cost of delegating to the
platform:** correct AT integration bought at the price of cross-engine
consistency.

### Caveat 2 — APG contradicts native behaviour on entry

APG records, about its own `Tab` rule, that **some browsers put `Shift+Tab`
into an unchecked native radio group on the _last_ radio**, not the first. APG
states the divergence and does not resolve it.

AAL inherits whatever the browser does. This is untested — see D-R6.

## Focus — no roving tabindex

| Moment     | Behaviour                                                             |
| ---------- | --------------------------------------------------------------------- |
| Tab order  | **One tab stop** for the whole group, provided by the platform.       |
| Entry      | The checked radio; the first when none checked (subject to caveat 2). |
| Within     | Arrow keys; selection follows focus.                                  |
| `tabindex` | **AAL sets none, anywhere.**                                          |

PRD §9.3 line 1103 says "roving `tabindex` inside". That describes the APG
_example's_ technique, not AAL's implementation — `radio-group.ts` contains no
`tabindex` at all, because same-`name` native radios are already one tab stop
with arrow selection and the browser already puts the stop on the checked
radio. **§9.3 is inaccurate here** (D-R4).

Worth noting where the APG's roving-tabindex rules actually live: the pattern
page gives no `tabindex` guidance at all. The rules appear only on an example
page that APG itself labels as "an illustrative example of one way of using
ARIA" (D-R1).

## Why `<fieldset>` + `<legend>` + an explicit role

`<fieldset>`/`<legend>` gives a group of controls a shared accessible name
natively. A screen reader announces "Delivery method, radio button, Standard,
1 of 3" — group name, role, option, **and position**. Reproducing that with a
`<div>`, `role="radiogroup"` and `aria-label` loses the position announcement
in several readers.

The fieldset also carries an **explicit `role="radiogroup"`**, because a bare
`<fieldset>` maps to role `group`, which does not say what kind of group it
is. This was not a precaution — the Playwright accessibility-tree assertion
caught that the computed role was `group` while the markup looked correct.
That is exactly why TR-04 requires assertions against the tree rather than the
DOM.

It is still an ARIA role overriding a native element, in a library whose rule
is to prefer native semantics. It needs an ADR.

## States and properties

| State       | Attribute                                                          | Implemented by                           |
| ----------- | ------------------------------------------------------------------ | ---------------------------------------- |
| Checked     | `checked`, `aria-checked`                                          | Platform                                 |
| Group role  | `role="radiogroup"` on the fieldset                                | **AAL** — native maps to `group`         |
| Group name  | `<legend>`                                                         | Platform                                 |
| Required    | `aria-required` on the fieldset, plus visually-hidden "(required)" | AAL                                      |
| Description | `aria-describedby` → hint + error                                  | AAL                                      |
| Invalid     | `aria-invalid` on the fieldset, gated on `touched`                 | **AAL** — added 2026-12-24 (D-R5, fixed) |
| Disabled    | native `disabled` on the fieldset or per option                    | Platform                                 |

---

# Switch — `<aal-switch>`

A checkbox with `role="switch"`. The difference is semantic, not cosmetic: a
checkbox is "include this", a switch is "this is on or off, and it takes
effect immediately". A settings toggle announced as a checkbox implies a Save
button that is not coming.

`aria-checked` is set **explicitly** rather than relying on the native
checkbox's implicit `checked` → `aria-checked` mapping: once the role is
overridden to `switch`, that mapping is no longer guaranteed across assistive
technologies, and a switch reporting no state is worse than no switch.

> **Not covered by this specification.** The APG **Switch** pattern was not
> fetched for this document, so nothing here is sourced for `AalSwitch` beyond
> what §9.9 already fixed. It needs its own extraction before any conformance
> claim is made for it (D-C6).

---

## Target size — SC 2.5.8

The label text is part of the hit area, so the total target comfortably exceeds
24×24 CSS px. The indicator alone does not, which is why the label must stay
clickable — `<label for>` rather than a sibling `<span>`.

## Forced colors — AR-19

The whole reason for keeping the native input. The OS draws the real control;
the decorative indicator is `aria-hidden` and drawn with `currentColor` and
system keywords so it survives rather than disappearing.

## SC covered

1.3.1 · 1.4.1 · 1.4.3 · 1.4.11 · 2.1.1 · 2.4.3 · 2.4.7 · **2.5.3** · **2.5.8** ·
3.2.2 · 3.3.1 · 3.3.2 · 4.1.2

Bold are new in WCAG 2.2. All cross-checked against PRD Appendix B.

Three are **additions to §9.3's list**, all present in Appendix B:

- **2.5.3 Label in Name** — the visible `<label>` text _is_ the accessible name
  for both controls. This is the SC that makes that mandatory.
- **3.2.2 On Input** — the radio group's selection-follows-focus means an arrow
  key changes the control's value. This is the SC that constrains what may
  follow, and the one a consumer violates by wiring a radio group to navigation
  or submit.
- **1.4.3 Contrast (Minimum)** — label and hint text. §9.3 omits it while §9.1
  and §9.2 include it.

## Known failures it prevents

- **Checkbox invisible in High Contrast mode.** The native input is still
  there, so the OS draws it.
- **A tri-state parent announcing as unchecked.** `aria-checked="mixed"`.
- **A radio "group" that is several one-option groups.** The shared `name` is
  generated, not author-supplied by default.
- **A group whose name is lost.** `<legend>`, not `aria-label` on a `<div>`.

---

## Divergences

### Within the APG itself — dissertation material

| ID       | Divergence                                                                                                                                                                                                                                                                                                                 |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **D-C1** | The Checkbox pattern's keyboard section lists **only `Space`**. Both example pages add a `Tab` row. The pattern's interaction table is incomplete as a test basis — and ENGINEERING.md requires one test per interaction-table row.                                                                                             |
| **D-C2** | APG's checkbox examples build the control from `<div role="checkbox">` while APG's own general guidance is "No ARIA is better than Bad ARIA". The mixed-state example is internally inconsistent: the tri-state parent is a `<div role="checkbox">` while the controlled children are native checkboxes in a `<fieldset>`. |
| **D-C5** | Mixed-state restoration is **optional** in the pattern ("in some implementations") and the **documented default** in the example.                                                                                                                                                                                          |
| **D-R1** | The Radio pattern page gives no `tabindex` guidance at all; the roving-tabindex rules exist only in a page APG labels as illustrative.                                                                                                                                                                                     |
| **D-R3** | APG explicitly records that its own `Tab`/`Shift+Tab` rule **does not match native browser behaviour** for an unchecked group, and does not resolve it.                                                                                                                                                                    |

### AAL against the PRD and the APG

| ID       | Where                              | Disagreement                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| -------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **D-R2** | PRD §9.3 L1102                     | Claims unqualified arrow **wrap**. WebKit clamps (D-009). The PRD asserts conformance the platform does not deliver on one of three required engines.                                                                                                                                                                                                                                                                                             |
| **D-R4** | PRD §9.3 L1103                     | Claims "roving `tabindex` inside". AAL sets no `tabindex` anywhere; the single tab stop is native.                                                                                                                                                                                                                                                                                                                                                |
| **D-R5** | `radio-group.ts`                   | §9.3 requires "`aria-invalid` + group-level error on the fieldset". The error paragraph rendered and `aria-describedby` pointed at it, but **`aria-invalid` was absent** — so the group looked correct while nothing exposed it as invalid. **FIXED 2026-12-24**, as a semver-major change under ADR-0010.                                                                                                                                        |
| **D-R6** | `e2e/keyboard/radio-group.spec.ts` | No test covers the `Tab` row's **unchecked** branch ("focus is set on the first radio button"), nor APG's note about `Shift+Tab` landing on the last. Only the checked branch is tested.                                                                                                                                                                                                                                                          |
| **D-R7** | PRD §9.3 L1103                     | "RTL inverts `←`/`→` (FR-13)" is asserted as AAL behaviour. For native radios this is **browser** behaviour and is not uniform; APG says nothing about RTL in either pattern. Currently an unsourced claim.                                                                                                                                                                                                                                       |
| **D-C3** | `checkbox.ts`                      | `indeterminate` is a read-only `input()`. The APG mixed-state `Space` cycle is not implemented — AAL can display mixed but never enter it from the keyboard.                                                                                                                                                                                                                                                                                      |
| **D-C4** | `checkbox.ts`                      | AAL wrote `aria-checked="mixed"` **alongside** `[indeterminate]`, giving one ARIA state two origins. **FIXED 2026-12-23** by removing the attribute. Measurement settled it more bluntly than expected: in Chromium's real tree over CDP, and in WebKit, `aria-checked="mixed"` with no `indeterminate` computes to **checked=false** — on a native checkbox the attribute is ignored outright, so it was never a competing origin. It was inert. |
| **D-C6** | `checkbox.ts` (`AalSwitch`)        | `role="switch"` + explicit `aria-checked` on a native checkbox. Neither fetched pattern covers this. Nothing in this document sanctions it.                                                                                                                                                                                                                                                                                                       |

**D-C4 was the most serious, and it is fixed.** It was never a conformance
failure — both origins agreed — but it falsified, in one line, the property the
dissertation claims to have engineered.

Removing it cost something worth recording. jsdom does not implement the
`indeterminate` → mixed mapping, and Testing Library's `checked` option is
boolean-only, so the mixed **state** can no longer be asserted in the unit
suite — only the native property and the absence of an attribute. While AAL
wrote the attribute, those unit tests read AAL's own output back and felt like
they had verified the accessibility tree. They never had: the assertion would
have passed identically in an environment where the mapping did not exist. The
real check now runs in a browser (`e2e/keyboard/table.spec.ts`). A smaller
claim, honestly made, in place of a larger one that was never true.

---

## Verification status

| Check                                                      | Where                                                                              | Result                                                                                                                                                                                                 |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Group exposed as a named `radiogroup`                      | `e2e/keyboard/radio-group.spec.ts`                                                 | PASS                                                                                                                                                                                                   |
| One radio per option, label as accessible name             | e2e                                                                                | PASS                                                                                                                                                                                                   |
| Whole group is a single tab stop                           | e2e                                                                                | PASS                                                                                                                                                                                                   |
| `↓` moves focus and selects in one step                    | e2e                                                                                | PASS                                                                                                                                                                                                   |
| `↑` moves backwards and selects                            | e2e                                                                                | PASS                                                                                                                                                                                                   |
| `→` / `←` behave as `↓` / `↑`                              | e2e                                                                                | PASS                                                                                                                                                                                                   |
| Arrow wrap                                                 | e2e, `browserName`-branched                                                        | PASS on Chromium + Firefox · **WebKit clamps (D-009)**                                                                                                                                                 |
| `Tab` re-entry lands on the checked radio                  | e2e                                                                                | PASS                                                                                                                                                                                                   |
| `Space` toggles the checkbox                               | e2e                                                                                | PASS                                                                                                                                                                                                   |
| `Space` toggles the switch, `aria-checked` follows         | e2e                                                                                | PASS                                                                                                                                                                                                   |
| Component states, axe                                      | `libs/components/choice/src/choice.spec.ts`                                        | PASS                                                                                                                                                                                                   |
| Contrast, all themes                                       | `tools/contrast-validator`                                                         | PASS — 120/120 across 3 themes                                                                                                                                                                         |
| **`Tab` into an unchecked group lands on the first radio** | —                                                                                  | **NOT TESTED** — D-R6, a missing APG interaction-table row                                                                                                                                             |
| `aria-invalid` on the GROUP once touched, and on no radio  | `libs/components/choice/src/choice.spec.ts`                                        | PASS — added with the fix                                                                                                                                                                              |
| **Mixed-state `Space` cycle**                              | —                                                                                  | **NOT IMPLEMENTED** — D-C3                                                                                                                                                                             |
| Single origin for the mixed checked state                  | `libs/components/choice/src/choice.spec.ts` + `e2e/keyboard/table.spec.ts`         | PASS — fixed 2026-12-23                                                                                                                                                                                |
| RTL                                                        | `e2e/rtl/mirroring.spec.ts`                                                        | PASS (Chromium) — arrow inversion, mirroring, no overflow, components operable                                                                                                                         |
| forced-colors                                              | `e2e/forced-colors/`                                                               | PASS (Chromium) — Playwright emulates forced colours nowhere else                                                                                                                                      |
| Reflow at 320 px                                           | `e2e/a11y/`                                                                        | PASS (Chromium)                                                                                                                                                                                        |
| SSR render + hydration                                     | `eslint.config.js` (SSR-safety rules) + `libs/a11y-core/src/lib/a11y-core.spec.ts` | **PARTIAL** — browser globals are now a lint error and id generation is proven deterministic across fresh injectors, but no component has ever been rendered by `platform-server`. See the note below. |
| Text-spacing override, 200% zoom                           | `e2e/text-spacing/adaptation.spec.ts`                                              | PASS (Chromium) — SC 1.4.12 overrides and 200% root size applied together, at a 640px viewport                                                                                                         |
| Switch, against the APG Switch pattern                     | —                                                                                  | **NOT SPECIFIED** — D-C6                                                                                                                                                                               |
| Storybook page                                             | `libs/components/choice/src/choice.stories.ts`                                     | PASS — one story per documented state, so addon-a11y audits each                                                                                                                                       |
| Bundle budget                                              | `tools/bundle-budget`                                                              | PASS — 4.1 KB of the 6 KB NFR-02 limit, minified + gzipped, with `@aal/*` and `@angular/*` external                                                                                                    |
| NVDA + Firefox                                             | —                                                                                  | **NOT RUN**                                                                                                                                                                                            |
| VoiceOver + Safari                                         | —                                                                                  | **NOT RUN** — no macOS device available                                                                                                                                                                |

These components are **not** Definition-of-Done complete. Two rows are
failures rather than unrun checks.

## ADRs this spec requires

1. **Native inputs instead of APG's `<div role="checkbox">` / `<div role="radio">`
   examples.** The defining decision for both components, and the direct cause
   of D-009 (WebKit clamping) and D-C3 (no tri-state cycle). The trade-off —
   correct AT integration and form participation, bought at the price of
   cross-engine consistency and two APG behaviours — is argued well in the
   TSDoc but has no ADR, and Appendix D has no entry for it.
2. **Accepting WebKit's non-wrapping arrows** rather than forcing wrap with a
   keydown handler. Whichever is chosen, §9.3 must stop claiming unqualified
   wrap.
3. ~~**Single origin for the mixed checked state** (D-C4)~~ — **resolved
   2026-12-23 by measurement rather than by decision.** `aria-checked` is
   ignored on a native checkbox, so there was only ever one origin; the
   attribute was inert. No ADR needed. The switch keeps its `aria-checked` as
   an explicit, bounded exception, because overriding a native role is exactly
   where a screen reader may stop following the HTML-AAM mapping — and a
   browser accessibility tree is not an assistive technology. The NVDA and
   VoiceOver passes settle that one (D-C6).
4. **Whether `AalCheckbox` implements the APG mixed-state cycle** (D-C3),
   including restoration. The APG's own optional-vs-default ambiguity (D-C5)
   is part of the record.
5. **Explicit `role="radiogroup"` overriding `<fieldset>`'s native `group`.**
   The tree-assertion evidence is strong and deserves more than a code comment.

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
