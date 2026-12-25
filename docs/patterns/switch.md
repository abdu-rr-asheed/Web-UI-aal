# Switch — accessibility specification

**Component:** `@aal/components/choice` → `<aal-switch>` · **Status:** implemented, one divergence open
**PRD reference:** §9.9 · **APG pattern:** [Switch](https://www.w3.org/WAI/ARIA/apg/patterns/switch/)
**APG source read:** 2026-12-25
**Last updated:** 2026-12-25

---

## Switch or checkbox?

A checkbox is _"include this"_. A switch is _"this is on or off, and it takes
effect immediately"_. Screen readers announce them differently, and a settings
toggle announced as a checkbox implies a Save button that is not coming.

## Keyboard interaction

| Key     | APG result                      | Status                           | Implemented by                  |
| ------- | ------------------------------- | -------------------------------- | ------------------------------- |
| `Space` | Changes the state of the switch | pattern                          | **Platform**                    |
| `Tab`   | Moves focus to the switch       | **example only** (all three)     | **Platform**                    |
| `Enter` | Changes the state               | pattern, marked **"(Optional)"** | **not implemented** — see below |

### `Enter` and the three disagreeing examples

APG ships **three** Switch examples and they do not agree:

| Example            | Element               | `Enter`           |
| ------------------ | --------------------- | ----------------- |
| `switch/`          | `<div role="switch">` | yes               |
| `switch-button/`   | `<button>`            | yes               |
| `switch-checkbox/` | **native checkbox**   | **no row at all** |

ADR-0012 makes the example normative where it contradicts the pattern — but it
does not say _which_ example when three examples disagree with each other.

**The rule applied here: the example whose host element matches the one AAL
ships.** That is `switch-checkbox`, which omits `Enter` entirely — consistent
with native checkbox behaviour, where `Enter` submits the form rather than
toggling. So `Space` only, and that is now **sourced** rather than assumed.

This extends ADR-0012 and should be recorded there.

## Element, role and state

| Aspect      | Specification                                           | Source                                                                                                              |
| ----------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| **Element** | Native `<input type="checkbox">`, retained and restyled | AAL                                                                                                                 |
| **Role**    | `role="switch"` on the native checkbox                  | **example** — `switch-checkbox` sanctions exactly this. The pattern page does not mention overriding a native role. |
| **Name**    | `<label for>`                                           | pattern + example                                                                                                   |
| **State**   | See the open divergence below                           | —                                                                                                                   |

### The open divergence: `aria-checked` on a native checkbox

The APG pattern says that when the switch element **is** an
`<input type="checkbox">`, the native `checked` attribute is used **in place
of** `aria-checked`. The `switch-checkbox` example's attribute table lists
neither — only `role` and `aria-hidden`.

**AAL writes `aria-checked` explicitly.** That contradicts the pattern.

The reasoning for keeping it, stated fairly: overriding a native element's role
is exactly the case where an assistive technology may stop following the
HTML-AAM mapping, and a switch reporting no state is worse than a redundant
attribute. Measurement on 2026-12-25 showed it is **redundant in the browser
tree** — Chromium and WebKit both report `checked` from the native property
alone, with or without it — but a browser accessibility tree is not an
assistive technology, and that is the question that matters.

This is the sibling of **D-C4**, where the equivalent attribute on a plain
checkbox turned out to be _inert_ and was removed. Here it is not inert: the
role is overridden, so the mapping is genuinely in doubt.

**Resolution:** the NVDA and VoiceOver passes settle it. Until then the
attribute stays, documented as a deliberate, bounded exception to the
single-origin rule rather than an oversight. Removing it afterwards is
semver-major under ADR-0010 either way, so deferring costs one major bump.

## Label stability — APG's only emphatic requirement

APG marks this **"Important:"** and calls it **"critical"**: the label on a
switch must not change when its state changes. It is the single strongest
statement on the page.

A switch whose label flips between "Enable notifications" and "Disable
notifications" gives a screen-reader user no stable thing to refer to, and the
announcement contradicts the state — "Disable notifications, on".

**AAL has no guard against this.** The label is projected content and the
component never inspects it. A dev-mode `A11yAssertService` check comparing the
rendered name across state changes is the obvious fix and is not written.

## Grouping

APG specifies `role="group"` + `aria-labelledby`, **or** `<fieldset>` with a
`<legend>`, for a labelled set of switches.

**AAL has no group construct for switches at all.** `AalRadioGroup` has one; a
labelled set of switches cannot currently be built correctly with this API.
`<fieldset>`/`<legend>` would match the radio group and keep the name native.

## Forced colors — AR-19

The custom track is hidden and the native input restored, so the OS draws a
real control. Asserted in `e2e/forced-colors/forms-and-overlays.spec.ts`.

## SC covered

1.3.1 · 1.4.1 · 1.4.3 · 1.4.11 · 2.1.1 · 2.4.3 · 2.4.7 · **2.5.3** · **2.5.8** ·
3.2.2 · 4.1.2

PRD §9.9 listed only 4.1.2 and 1.4.1, which was thinner than the component
warrants; corrected 2026-12-25.

---

## Verification status

| Check                                             | Where                                          | Result                                                         |
| ------------------------------------------------- | ---------------------------------------------- | -------------------------------------------------------------- |
| `role="switch"` with a native input underneath    | `libs/components/choice/src/choice.spec.ts`    | PASS                                                           |
| `Space` toggles, state follows                    | `e2e/keyboard/radio-group.spec.ts`             | PASS                                                           |
| Native control drawn by the OS in forced colours  | `e2e/forced-colors/`                           | PASS (Chromium)                                                |
| axe                                               | component spec                                 | PASS                                                           |
| Contrast, all themes                              | `tools/contrast-validator`                     | PASS — 120/120 across 3 themes                                 |
| Reflow · RTL · text-spacing                       | `e2e/`                                         | PASS (Chromium)                                                |
| Bundle budget                                     | shares `@aal/components/choice`                | PASS — 4.1 KB of 6 KB combined                                 |
| Storybook page                                    | `libs/components/choice/src/choice.stories.ts` | PASS                                                           |
| **`aria-checked` vs APG's native-`checked` rule** | —                                              | **OPEN** — deliberate exception; the SR passes settle it       |
| **Label-stability guard**                         | —                                              | **NOT IMPLEMENTED** — APG's only "critical" requirement        |
| **Switch group construct**                        | —                                              | **NOT IMPLEMENTED** — a labelled set cannot be built correctly |
| SSR render + hydration                            | lint rules + id determinism                    | **PARTIAL**                                                    |
| NVDA + Firefox                                    | `docs/sr-scripts/switch.md`                    | **NOT RUN**                                                    |
| VoiceOver + Safari                                | `docs/sr-scripts/switch.md`                    | **NOT RUN** — no macOS device available                        |

## ADRs this spec requires

1. **Extend ADR-0012:** which example governs when APG's own examples disagree.
   Proposed rule — the one whose host element matches what AAL ships.
2. **`aria-checked` on a role-overridden native checkbox** — keep, remove, or
   keep-until-the-SR-passes. Major whenever it changes.
3. **A switch grouping API** — `<fieldset>`/`<legend>`, matching the radio group.
