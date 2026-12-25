# Alert / Toast — accessibility specification

**Component:** `@aal/components/alert` · **Status:** implemented, awaiting manual screen-reader verification
**PRD reference:** §9.9 · **APG pattern:** [Alert](https://www.w3.org/WAI/ARIA/apg/patterns/alert/)
**APG source read:** 2026-12-25
**Last updated:** 2026-12-25

---

## What APG actually says

Less than you would expect, and the gaps matter more than the content.

The pattern page has **one sentence** of roles and properties ("The widget has
a role of `alert`"), **no** states table, and a keyboard section reading
**"Not applicable."** in full. What it does say is emphatic:

> Because alerts are intended to provide important and potentially
> time-sensitive information without interfering with the user's ability to
> continue working, **it is crucial they do not affect keyboard focus**.

and

> It is also important to **avoid designing alerts that disappear
> automatically**.

Both are implemented: focus is never moved, and **auto-dismiss is off by
default**.

## Element, role and states

| Aspect       | Specification                                                      | Source                                                                               |
| ------------ | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| **Region**   | A container rendered **unconditionally**; only its contents change | AAL, corroborated by the APG example, which inserts text into a pre-existing element |
| **Role**     | `role="alert"` (assertive) or `role="status"` (polite)             | `alert` from APG; **`status` is not in this pattern** — see below                    |
| **Live**     | `aria-live` set explicitly as well as the role                     | AAL — the role's implicit mapping is not uniform across readers                      |
| **Atomic**   | `aria-atomic="true"` — the whole region is the message             | APG example (noted as implicit on the role)                                          |
| **Keyboard** | None                                                               | APG: "Not applicable."                                                               |

### Why the region is always rendered

A live region inserted at the same instant as its text is routinely missed —
the screen reader was not observing the node yet. The `@if` is therefore on the
_content_, never on the region.

APG supports this indirectly: its example describes activating a trigger that
causes a message to be **inserted into** the existing alert element.

### `role="status"` is not from this pattern

APG has no Status pattern page. AAL's polite variant is sourced from **SC
4.1.3 Status Messages** and from ARIA, not from APG Alert, and this document
says so rather than citing APG for both tones.

## The dismiss button sits outside the live region

**This was a defect until 2026-12-25.** `aria-atomic="true"` tells assistive
technology to present the entire region as the message whenever any part of it
changes — and a control's accessible name is part of that text alternative. So
an alert meant to announce _"Error: payment declined"_ announced _"Error:
payment declined, Dismiss message"_: the label of a button read as though it
were part of the sentence.

The button is now a sibling of the live region inside the visual shell.
Nothing moves on screen; only the boundary of what gets announced changes.

**APG offers no guidance at all here.** The words _interactive_, _focusable_,
_dismiss_, _close_ and _button_ do not appear anywhere on the Alert pattern
page, and its example's container receives text only. A dismissible toast —
one of the most common components on the web — has no normative answer in the
APG. That is a finding, not an oversight on our part, and it is why this is
AAL's documented decision rather than a citation.

## Tone is never carried by colour alone — AR-13 / SC 1.4.1

Three channels, always: an icon, the border colour, **and** a visually-hidden
spoken prefix (`"Error: "`). A red border says nothing to a screen-reader user
and nothing at all to someone with a colour-vision deficiency.

## Timing — SC 2.2.1

Auto-dismiss is **off by default**. When a consumer enables it, the duration is
theirs to justify: APG warns that an alert disappearing too quickly fails WCAG,
and a message the user cannot finish reading is not a message.

> **A note on APG's own citations.** The Alert page cites WCAG 2.0 **SC 2.2.3
> No Timing** and **2.2.4 Interruptions** — both **Level AAA**, and neither in
> PRD Appendix B. AAL maps to **2.2.1 Timing Adjustable** and **2.2.2 Pause,
> Stop, Hide** instead, which are the AA-scope equivalents. Recorded here
> because citing an AAA criterion in an AA-scope list is precisely the error
> corrected in PRD §9.9a.

## SC covered

1.3.1 · 1.4.1 · 1.4.3 · 2.2.1 · 2.2.2 · **4.1.3**

All cross-checked against Appendix B.

## Known failure it prevents

**A toast that steals focus.** The most common implementation error for this
component, and the one APG calls "crucial" to avoid: a notification that
yanks the caret out of the field the user was typing in.

---

## Divergences

| ID       | Divergence                                                                                                                                                                                                                                                   |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **D-A1** | APG is **silent on interactive content inside an alert**. The dismissible toast has no normative answer; AAL's placement is its own decision (above).                                                                                                        |
| **D-A2** | `role="status"` is outside this pattern entirely — sourced from SC 4.1.3.                                                                                                                                                                                    |
| **D-A3** | APG cites two **Level AAA** criteria; AAL substitutes the AA-scope equivalents.                                                                                                                                                                              |
| **D-A4** | APG notes screen readers **do not announce alerts present before page load completes**. AAL's always-rendered region is right because of this — but a server-rendered alert _with a message already in it_ would be silent. Untested; SSR is PARTIAL anyway. |

---

## Verification status

| Check                                             | Where                                        | Result                                                                                                            |
| ------------------------------------------------- | -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Region rendered before any message exists         | `libs/components/alert/src/overlays.spec.ts` | PASS                                                                                                              |
| `role="alert"` assertive / `role="status"` polite | component spec                               | PASS                                                                                                              |
| Nothing focusable unless dismissible              | component spec                               | PASS                                                                                                              |
| Dismiss button has an accessible name             | component spec                               | PASS                                                                                                              |
| **Dismiss button outside the atomic region**      | component spec                               | PASS — added with the fix, 2026-12-25                                                                             |
| Message still inside the region                   | component spec                               | PASS                                                                                                              |
| Tone announced in words, not only colour          | component spec                               | PASS                                                                                                              |
| axe, every documented state                       | component spec                               | PASS                                                                                                              |
| Contrast, all themes                              | `tools/contrast-validator`                   | PASS — 120/120 across 3 themes                                                                                    |
| forced-colors                                     | `e2e/forced-colors/`                         | PASS (Chromium)                                                                                                   |
| Reflow at 320 px · RTL · text-spacing             | `e2e/`                                       | PASS (Chromium)                                                                                                   |
| Bundle budget                                     | `tools/bundle-budget`                        | PASS — 2.0 KB of the 6 KB limit                                                                                   |
| Storybook page                                    | `libs/components/alert/src/alert.stories.ts` | PASS                                                                                                              |
| **What is actually announced**                    | —                                            | **NOT VERIFIED** — needs the NVDA pass. This is the component whose correctness is least observable from the DOM. |
| SSR render + hydration                            | lint rules + id determinism                  | **PARTIAL** — see D-A4                                                                                            |
| NVDA + Firefox                                    | `docs/sr-scripts/alert.md`                   | **NOT RUN**                                                                                                       |
| VoiceOver + Safari                                | `docs/sr-scripts/alert.md`                   | **NOT RUN** — no macOS device available                                                                           |
