# Text Field — accessibility specification

**Component:** `@aal/components/text-field` · **Status:** implemented, awaiting manual screen-reader verification
**PRD reference:** §9.2 · **APG pattern:** none — native input with correct labelling
**Last updated:** 2026-12-24

---

## Why this component has no APG pattern

The APG documents patterns for widgets that HTML does not provide. A text input
is not one of them: `<input>` and `<textarea>` already carry the right role,
the right keyboard model and the right form behaviour. There is nothing to
re-create.

What goes wrong with text fields is never the control. It is everything
_around_ it — the label that drifted away from its `for`/`id` pair during a
refactor, the error text sitting in a `<span>` nothing points at, the
placeholder doing a label's job. Unlabelled inputs appear on **48.6%** of the
WebAIM Million sample, and almost none of those authors were unaware that
`<label>` exists.

So this component's job is not to implement a control. It is to make the
assembly impossible to get wrong, by not letting the consumer do the assembly.

## Element and role

| Aspect        | Specification                                                                                                                                                                                                                                  |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Element**   | Native `<input>` or `<textarea>`. Never a `contenteditable` div, never a styled wrapper pretending to be a control.                                                                                                                            |
| **Role**      | Implicit, from the element and its `type`. Never set explicitly.                                                                                                                                                                               |
| **Type**      | `text` · `email` · `password` · `search` · `tel` · `url` · `number`. A closed union — `type="date"` is excluded deliberately, because the native date picker's keyboard model varies enough between browsers that one spec cannot describe it. |
| **Multiline** | `multiline` renders `<textarea>` instead. Same label, hint and error machinery.                                                                                                                                                                |
| **Structure** | Label, control, hint, error and counter are all rendered by this component. The consumer supplies text, not markup.                                                                                                                            |

## Accessible name

The name comes from a real `<label for>` pointing at the control's
`AriaIdService` id. Both ids are generated; neither can be hand-written.

`label` is `input.required<string>()`, so omitting it is a **compile error**,
not a runtime warning. This is the clearest case in the library of PRD §7.11
rule 2 — accessible name type-required where it cannot be derived from
projected content.

### Why `label` is a string input and not projected content

PRD §7.11 rule 4 prefers content projection over string inputs. This component
deliberately does not follow it, and the reason is worth stating because it
looks like a violation.

A projected label would have to be rendered inside a `<label>` element this
component owns, so the consumer gains the ability to put arbitrary markup in a
label — including interactive markup, which is invalid inside `<label>` and
breaks click-to-focus. The input is a plain string because a field label
_should_ be a plain string. Rule 4 exists to stop `[label]="'Save'"` on a
**button**, whose content is genuinely rich; it is not a general ban.

### `hideLabel`

Visually hides the label, keeping it in the accessibility tree via the
`.aal-visually-hidden` clip pattern. For a search field beside a magnifier
icon. **Not** a way to save vertical space on an ordinary form — the label is
the only persistent description a sighted user with a memory or attention
impairment has.

## Keyboard interaction

Native text editing, unmodified. **No key is intercepted.** There is no
`keydown` handler on the control at all.

| Key                                            | Result                               | Implemented by                         |
| ---------------------------------------------- | ------------------------------------ | -------------------------------------- |
| All text editing, selection and caret movement | Platform behaviour                   | The native element                     |
| `Tab` / `Shift+Tab`                            | Move focus in and out. One tab stop. | The native element                     |
| Paste                                          | Always permitted (AR-22 / SC 3.3.8)  | The native element — nothing blocks it |

Paste is called out because blocking it is an active choice some
"security-conscious" forms still make, and it defeats password managers, which
is precisely the mechanism SC 3.3.8 Accessible Authentication exists to
protect.

## Focus behaviour

| Moment            | Behaviour                                                                                                                                                                     |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tab order         | One standard tab stop, in DOM order.                                                                                                                                          |
| On blur           | `touched` becomes true. This is what gates the error state.                                                                                                                   |
| On submit failure | `focusWithError()` moves focus to the control, sets `touched`, and announces `"{label}: {error}"` assertively.                                                                |
| Disabled          | Native `disabled` — removed from the tab order. Appropriate here: unlike a disabled _tab_, a disabled text field is not something the user needs to discover and navigate to. |

The announcement is prefixed with the field's label because the user hears it
out of context. A live-region message that says only "Required" does not say
which of eight fields is the problem (AR-12).

## States and properties

| State       | Attribute                                                  | Notes                                                                                                                       |
| ----------- | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Description | `aria-describedby` = hint id, then error id                | Order matters — see below.                                                                                                  |
| Invalid     | `aria-invalid="true"`                                      | Only when there is an error **and** `touched`.                                                                              |
| Required    | `aria-required="true"` plus a visually-hidden "(required)" | The `*` is `aria-hidden`: it is a convention the user has to already know, and several readers do not announce punctuation. |
| Read-only   | native `readonly`                                          | Still focusable and still readable.                                                                                         |
| Disabled    | native `disabled`                                          | Set by Reactive Forms through `setDisabledState`, never by mutating the input.                                              |
| Max length  | native `maxlength`                                         | Plus the counter below, when `showCounter`.                                                                                 |

### Hint before error, always

`aria-describedby` references are announced in reference order. Hearing
_"That date is not valid"_ before _"Enter a date as DD/MM/YYYY"_ is backwards:
the instruction should arrive while it can still prevent the mistake, not
after. The computed order is therefore hint-then-error, never the reverse, and
there is a test pinning it.

### Why `aria-invalid` waits for `touched`

Marking every empty required field invalid on load means a screen-reader user
tabbing through a fresh form hears "invalid" on every control before typing a
single character. The state is factually true and practically useless. It
appears once the user has had a chance to satisfy the field and has left it.

## Announcements

| Event                           | Politeness    | Text                                  |
| ------------------------------- | ------------- | ------------------------------------- |
| Submit-time validation failure  | **assertive** | `"{label}: {error}"`                  |
| Character counter at 80% of max | polite        | `"{label}: {n} characters remaining"` |
| Character counter at 100%       | polite        | `"{label}: character limit reached"`  |
| Every other keystroke           | _silent_      | —                                     |

The counter announces at thresholds, not per keystroke. A live region updated
on every character produces a stutter of half-spoken numbers that drowns out
the user's own typing — the announcement equivalent of a screen full of
toasts. Thresholds give warning where it is useful and silence where it is not.

## Autofill — SC 1.3.5

`autocomplete` is a **typed union**, not a free string. `autocomplete="fname"`
is not a real token and silently does nothing; typing the union means that
mistake is a compile error.

This is an accessibility feature and not a convenience. Users with motor or
cognitive impairments rely on autofill to avoid re-entering data they have
already given, which is also the mechanism behind SC 3.3.7 Redundant Entry.

The union covers name, contact, address, organisation, credentials, one-time
codes and **payment**. The payment tokens were added on 2026-12-14 after the
accordion demo tried to build a checkout and could not: a consumer collecting
card details had to cast past the type to comply with SC 1.3.5, which defeats
the point of typing it. Payment is where autofill matters most, because
re-keying a card number by hand is exactly the task autofill exists to avoid.

## Target size — SC 2.5.8

The control's minimum block size is `--aal-target-min` (24 px), and the
clickable label extends the hit area above it. No separate measurement is
needed: the field is a block-level control that is always wider and taller
than the minimum.

## Forced colors — AR-19

The control is a native input, so the OS draws it. The custom border and
background are discarded in `forced-colors: active` and replaced by system
colours, which is the correct outcome. The error icon is a text glyph (`⚠`)
rather than a background image, so it survives.

## Reflow — AR-17 / SC 1.4.10

The field is a single column at every width. Label, hint, control, error and
counter stack vertically and wrap. There is no horizontal layout to break at
320 px.

## SC covered

1.3.1 · **1.3.5** · 1.4.1 · 1.4.3 · 2.4.6 · **2.5.8** · 3.3.1 · 3.3.2 · 3.3.3 ·
**3.3.7** · **3.3.8** · 4.1.2 · 4.1.3

Bold are new in WCAG 2.2. All cross-checked against PRD Appendix B.

## Known failures it prevents

- **Placeholder as label.** The label is required by the type system and always
  rendered; the placeholder is separate and optional.
- **Orphaned error text.** The error is rendered by the same component that
  owns the control's id, so the `aria-describedby` link cannot drift.
- **Colour-only error signalling.** Colour, an icon and text, together (AR-13).
- **Blocked paste.** Nothing intercepts it.

---

## Divergences from PRD §9.2

Recorded rather than quietly reconciled, because §9.2 is the specification and
the shipped component is not the same shape.

| #   | §9.2 says                                                                                                                                        | What ships                                                                                                                                                                      | Assessment                                                                                                                                                                                                                                                                                                                                               |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `<aal-field>` **container directive** providing ids to projected `aalLabel` / `aalControl` / `aalHint` / `aalError` children via hierarchical DI | A single `<aal-text-field>` component rendering all four parts, taking text as string inputs                                                                                    | **Deliberate and, I think, better** — the projected design hands the assembly back to the consumer, and the assembly is the thing that fails. But it is a different public API from the one the PRD specifies, and it needs an ADR. The `AalField` primitive in `libs/primitives/field/` still implements the DI design and is unused by this component. |
| 2   | Errors rendered in an `aria-live="polite"` region **inside the field**                                                                           | The error `<p>` is referenced by `aria-describedby` but is **not** a live region. Announcement happens only when the consumer calls `focusWithError()`                          | **Genuine gap.** A validation error that appears reactively — from an async validator, say — on a field the user has already touched and left is linked correctly but never announced. §9.2 asked for the live region precisely so this case is covered.                                                                                                 |
| 3   | —                                                                                                                                                | A dev-mode guard for placeholder-without-label existed but was **inert**: it called `announcer.polite('')`, which announces nothing, and `A11yAssertService` was never injected | **Was a defect; FIXED 2026-12-24.** The guard now calls `assert.fail('AR-11 / SC 3.3.2', …)`, names the offending placeholder, points at `hideLabel`, and treats a whitespace-only label as empty. Minor under ADR-0010 — no rendered ARIA changed.                                                                                                      |

Item 2 remains a component defect and is listed as a failure in the
verification table below. Item 3 was fixed on 2026-12-24.

---

## Verification status

| Check                                                         | Where                                                                              | Result                                                                                                                                                                                                 |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Label association, `for`/`id`                                 | `libs/components/text-field/src/text-field.spec.ts`                                | PASS                                                                                                                                                                                                   |
| `aria-describedby` hint-then-error order                      | component spec                                                                     | PASS                                                                                                                                                                                                   |
| `aria-invalid` gated on `touched`                             | component spec                                                                     | PASS                                                                                                                                                                                                   |
| Autofill token typing (SC 1.3.5)                              | component spec                                                                     | PASS                                                                                                                                                                                                   |
| Multiline renders `<textarea>`                                | component spec                                                                     | PASS                                                                                                                                                                                                   |
| Reactive Forms CVA, `setDisabledState`                        | component spec                                                                     | PASS                                                                                                                                                                                                   |
| Character counter thresholds                                  | component spec                                                                     | PASS                                                                                                                                                                                                   |
| axe — every documented state                                  | component spec                                                                     | PASS                                                                                                                                                                                                   |
| Contrast, all themes                                          | `tools/contrast-validator`                                                         | PASS — 120/120 across 3 themes                                                                                                                                                                         |
| **Reactive error announced without `focusWithError()`**       | —                                                                                  | **FAIL** — divergence 2, no live region                                                                                                                                                                |
| Empty / whitespace label reported through `A11yAssertService` | `libs/components/text-field/src/text-field.spec.ts`                                | PASS — 6 tests added with the fix                                                                                                                                                                      |
| `aria-describedby` resolves to the visible error once touched | `e2e/keyboard/radio-group.spec.ts` — filed there, not under a text-field spec      | PASS                                                                                                                                                                                                   |
| Keyboard e2e                                                  | —                                                                                  | **NOT WRITTEN** — there is no `e2e/keyboard/text-field.spec.ts`. Defensible (no custom key handling) but it means "no key is intercepted" is asserted by reading the source, not by a test             |
| Computed accessibility tree                                   | —                                                                                  | **NOT RUN** — no Playwright project renders this component for a tree snapshot                                                                                                                         |
| forced-colors                                                 | `e2e/forced-colors/`                                                               | PASS (Chromium) — Playwright emulates forced colours nowhere else                                                                                                                                      |
| Reflow at 320 px                                              | `e2e/a11y/`                                                                        | PASS (Chromium)                                                                                                                                                                                        |
| RTL                                                           | `e2e/rtl/mirroring.spec.ts`                                                        | PASS (Chromium) — arrow inversion, mirroring, no overflow, components operable                                                                                                                         |
| SSR render + hydration                                        | `eslint.config.js` (SSR-safety rules) + `libs/a11y-core/src/lib/a11y-core.spec.ts` | **PARTIAL** — browser globals are now a lint error and id generation is proven deterministic across fresh injectors, but no component has ever been rendered by `platform-server`. See the note below. |
| Text-spacing override, 200% zoom                              | `e2e/text-spacing/adaptation.spec.ts`                                              | PASS (Chromium) — SC 1.4.12 overrides and 200% root size applied together, at a 640px viewport                                                                                                         |
| Storybook page                                                | `libs/components/text-field/src/text-field.stories.ts`                             | PASS — one story per documented state, so addon-a11y audits each                                                                                                                                       |
| Bundle budget                                                 | `tools/bundle-budget`                                                              | PASS — 3.7 KB of the 6 KB NFR-02 limit, minified + gzipped, with `@aal/*` and `@angular/*` external                                                                                                    |
| NVDA + Firefox                                                | —                                                                                  | **NOT RUN**                                                                                                                                                                                            |
| VoiceOver + Safari                                            | —                                                                                  | **NOT RUN** — no macOS device available                                                                                                                                                                |

This component is **not** Definition-of-Done complete, and two of the open rows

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
> are failures rather than unrun checks.

## ADRs this spec requires

1. **Monolithic field component vs the §9.2 container-directive design** —
   divergence 1. Must also say what becomes of the unused `AalField` primitive.
2. **Error announcement policy** — divergence 2. A live region on every field
   is not free; the alternative is an explicit announce API the consumer must
   call, which is what ships today by accident rather than by decision.
