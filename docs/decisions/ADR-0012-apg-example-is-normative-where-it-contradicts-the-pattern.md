# ADR-0012 — Where an APG pattern page and its reference example disagree, AAL follows the example

**Status:** Accepted
**Date:** 2026-12-23
**PRD reference:** §9.4, §11.4, §19.5
**Supersedes / superseded by:** —

---

## Context

ENGINEERING.md says to prefer the APG source over memory, and the `apg-spec-extractor`
agent exists so keyboard tables are never written from recall. That instruction
assumes the APG speaks with one voice. It does not.

Reading the APG properly for the four remaining MUST component specs on
2026-12-24 turned up repeated, substantive disagreement between a **pattern
page** and the **reference example** linked from it. Not ambiguity — direct
contradiction about what a key does.

| Component                                              | Pattern page says                                               | Example says                                                                                            |
| ------------------------------------------------------ | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Select, collapsed `↑`                                  | Focus the **last** element in the popup (marked optional)       | Open and move visual focus to the **first** option                                                      |
| Select, open `↓`/`↑`                                   | Move visual focus **and select**                                | Move visual focus only; the value changes on `Enter`/`Space`/`Tab`/blur                                 |
| Select, `Space` `Home` `End` `Tab` `PageUp` `PageDown` | **Not defined** for a non-editable combobox                     | Fully specified                                                                                         |
| Checkbox                                               | Keyboard section lists **only `Space`**                         | Both examples add a `Tab` row                                                                           |
| Checkbox, tri-state                                    | Mixed-state restoration is optional — "in some implementations" | Implemented as the documented default                                                                   |
| Radio Group                                            | **No `tabindex` guidance at all**                               | Full roving-tabindex rules, on a page the APG labels "an illustrative example of one way of using ARIA" |

The project had no rule for this. AAL followed the example in some places, the
pattern in others, and in two cases neither — all by habit, none by decision.
Worse, a code comment in `libs/primitives/listbox/src/listbox.ts` asserted
"APG behaviour" for a behaviour **neither** page describes.

A dissertation claiming WAI-ARIA APG 1.2 conformance cannot leave the question
of what the APG _says_ to case-by-case instinct.

## Decision

**Where an APG pattern page and its own reference example contradict each
other, AAL implements the example, cites both, and records the divergence.**

Three corollaries:

1. **A behaviour that appears only in an example is still implementable**, and
   is labelled `example` in the component's pattern spec rather than presented
   as pattern-level requirement.
2. **A behaviour in neither page is an AAL extension**, labelled as such. It may
   be entirely correct — the dismiss-layer stack that makes `Escape` close only
   the top-most dialog is one — but it is never cited as APG.
3. **No code comment may claim "APG behaviour" without the row it comes from.**
   The claim is checkable, so it gets checked.

## Why the example wins

**It is the artefact that has been tested with assistive technology.** The APG
examples ship with support tables and are exercised against real screen readers;
the pattern pages are prose abstractions over them. Where the two disagree, the
example is the one whose behaviour someone has observed an AT user encounter.

**It is more complete.** The Checkbox pattern's keyboard section lists one key.
ENGINEERING.md requires one test per interaction-table row — against the pattern
page alone, a conformant Checkbox needs exactly one keyboard test, which is
obviously wrong. The example supplies the rows that make the requirement
meaningful.

**It is more specific where specificity matters.** "Selection may follow focus"
is a choice the pattern hands back to the implementer with a warning that it
"can be helpful for some users and seriously hinder others". The example makes
the choice. Deferring to it means AAL's behaviour matches what users of other
APG-derived widgets have already learned.

**The counter-argument, stated fairly:** the APG labels its examples as
illustrative, not normative. Following them elevates a non-normative artefact
above a normative one, and if an example is later rewritten, AAL's conformance
claim moves with it. That is a real cost. It is accepted because the
alternative — implementing prose that no AT user has ever been observed using —
is worse, and because the divergences are recorded rather than hidden, so a
future reader can see exactly which rows rest on which source.

## Consequences

**`AalSelect` has three keyboard rows that must change**, each previously
diverging from the example and none of them previously recorded:

| Row                            | Was                                                              | Becomes                                                         |
| ------------------------------ | ---------------------------------------------------------------- | --------------------------------------------------------------- |
| Collapsed `Home` / `End`       | Selected the first/last option **silently, with the popup shut** | Opens the listbox and moves visual focus                        |
| Collapsed printable characters | Selected the first match **silently, with the popup shut**       | Opens the listbox and moves visual focus to the match           |
| Open `Alt+↑`                   | Not implemented — fell through to plain `↑`                      | Commits the active option, closes, returns focus to the trigger |

The first two also raise **SC 3.2.2 On Input**: a keypress changed the control's
value with no popup visible and nothing announced. Opening the listbox makes the
change visible and reviewable before it is committed, which is the behaviour the
criterion is there to protect.

These are **semver-major under ADR-0010** — rendered keyboard bindings change.

**Collapsed `↑` is deliberately left as it is.** The pattern says focus the last
element; the example says the first; AAL opens on the _selected_ option, which
is a third behaviour and the one a native `<select>` gives. Changing it would
move the user's starting point away from their current value for no accessibility
gain. Recorded as a knowing divergence from both, which is what this ADR is for.

**Every pattern spec gains a source column.** `docs/patterns/select.md` already
marks each row `pattern`, `example` or `AAL`; the remaining specs follow.

**This rule does not apply between an APG page and a WCAG success criterion.**
WCAG is normative and wins outright. The APG is guidance about how to satisfy
it, and where APG guidance would produce a WCAG failure, the SC governs and the
conflict goes in its own ADR.
