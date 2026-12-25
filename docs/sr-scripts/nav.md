# Screen-reader script — nav

**Requirement:** TR-09 (MUST) · **Release:** 1.0.0
**Generated:** 2026-12-25 from `docs/patterns/nav.md` — do not edit by hand above this line.

---

## Before you start

- Run the docs app (`npm run start:docs`) or the playground, not Storybook —
  Storybook’s own chrome sits in the accessibility tree and will be read out.
- Record **what the screen reader actually said**, not whether you were happy with it.
  A bare "pass" cannot be reviewed by your supervisor, or by you in three weeks.
- An outcome is one of `supports`, `partially-supports`, `does-not-support`.
  Anything other than `supports` needs a note saying what is wrong.
- Leave a row `not-tested` rather than guessing. An honest gap is a finding;
  a guess is a false claim in a dissertation.

## NVDA + Firefox

Platform: Windows 11

| Field | Value |
| --- | --- |
| Tester |  |
| Date (YYYY-MM-DD) |  |
| NVDA version |  |
| Firefox version |  |

| # | Do this | Expected | Outcome | What was announced | Notes |
| --- | --- | --- | --- | --- | --- |
| 1 | Move the virtual cursor onto the component. What is announced? | Its role and its accessible name, in that order, with nothing extra. | not-tested |  |  |
| 2 | Change the component’s state (select, expand, check, sort — whatever it does). | The new state is announced WITHOUT the user having to move away and back. | not-tested |  |  |
| 3 | Tab to the component from outside it. | Focus lands where the visual focus ring is. The two must not disagree. | not-tested |  |  |
| 4 | Read through the component with the virtual cursor (NVDA browse mode / VoiceOver QuickNav), not Tab. | Every piece of information a sighted user gets is reachable, and nothing hidden is read. | not-tested |  |  |
| 5 | Press Tab. | anywhere | not-tested |  |  |
| 6 | Press Enter / Space. | on a submenu trigger | not-tested |  |  |
| 7 | Press Enter. | on a link | not-tested |  |  |
| 8 | Press Escape. | submenu open | not-tested |  |  |
| 9 | Press Escape. | collapsed viewport, panel open | not-tested |  |  |
| 10 | Press ↓. | on a submenu trigger, submenu open | not-tested |  |  |
| 11 | Press ↓ / ↑. | inside an open submenu | not-tested |  |  |
| 12 | Press ↓ / ↑. | on a top-level item | not-tested |  |  |

## NVDA + Chrome

Platform: Windows 11

| Field | Value |
| --- | --- |
| Tester |  |
| Date (YYYY-MM-DD) |  |
| NVDA version |  |
| Chrome version |  |

| # | Do this | Expected | Outcome | What was announced | Notes |
| --- | --- | --- | --- | --- | --- |
| 1 | Move the virtual cursor onto the component. What is announced? | Its role and its accessible name, in that order, with nothing extra. | not-tested |  |  |
| 2 | Change the component’s state (select, expand, check, sort — whatever it does). | The new state is announced WITHOUT the user having to move away and back. | not-tested |  |  |
| 3 | Tab to the component from outside it. | Focus lands where the visual focus ring is. The two must not disagree. | not-tested |  |  |
| 4 | Read through the component with the virtual cursor (NVDA browse mode / VoiceOver QuickNav), not Tab. | Every piece of information a sighted user gets is reachable, and nothing hidden is read. | not-tested |  |  |
| 5 | Press Tab. | anywhere | not-tested |  |  |
| 6 | Press Enter / Space. | on a submenu trigger | not-tested |  |  |
| 7 | Press Enter. | on a link | not-tested |  |  |
| 8 | Press Escape. | submenu open | not-tested |  |  |
| 9 | Press Escape. | collapsed viewport, panel open | not-tested |  |  |
| 10 | Press ↓. | on a submenu trigger, submenu open | not-tested |  |  |
| 11 | Press ↓ / ↑. | inside an open submenu | not-tested |  |  |
| 12 | Press ↓ / ↑. | on a top-level item | not-tested |  |  |

## VoiceOver + Safari

Platform: macOS

| Field | Value |
| --- | --- |
| Tester |  |
| Date (YYYY-MM-DD) |  |
| VoiceOver version |  |
| Safari version |  |

| # | Do this | Expected | Outcome | What was announced | Notes |
| --- | --- | --- | --- | --- | --- |
| 1 | Move the virtual cursor onto the component. What is announced? | Its role and its accessible name, in that order, with nothing extra. | not-tested |  |  |
| 2 | Change the component’s state (select, expand, check, sort — whatever it does). | The new state is announced WITHOUT the user having to move away and back. | not-tested |  |  |
| 3 | Tab to the component from outside it. | Focus lands where the visual focus ring is. The two must not disagree. | not-tested |  |  |
| 4 | Read through the component with the virtual cursor (NVDA browse mode / VoiceOver QuickNav), not Tab. | Every piece of information a sighted user gets is reachable, and nothing hidden is read. | not-tested |  |  |
| 5 | Press Tab. | anywhere | not-tested |  |  |
| 6 | Press Enter / Space. | on a submenu trigger | not-tested |  |  |
| 7 | Press Enter. | on a link | not-tested |  |  |
| 8 | Press Escape. | submenu open | not-tested |  |  |
| 9 | Press Escape. | collapsed viewport, panel open | not-tested |  |  |
| 10 | Press ↓. | on a submenu trigger, submenu open | not-tested |  |  |
| 11 | Press ↓ / ↑. | inside an open submenu | not-tested |  |  |
| 12 | Press ↓ / ↑. | on a top-level item | not-tested |  |  |

## JAWS + Chrome *(opportunistic — not required by TR-09)*

Platform: Windows 11

| Field | Value |
| --- | --- |
| Tester |  |
| Date (YYYY-MM-DD) |  |
| JAWS version |  |
| Chrome version |  |

| # | Do this | Expected | Outcome | What was announced | Notes |
| --- | --- | --- | --- | --- | --- |
| 1 | Move the virtual cursor onto the component. What is announced? | Its role and its accessible name, in that order, with nothing extra. | not-tested |  |  |
| 2 | Change the component’s state (select, expand, check, sort — whatever it does). | The new state is announced WITHOUT the user having to move away and back. | not-tested |  |  |
| 3 | Tab to the component from outside it. | Focus lands where the visual focus ring is. The two must not disagree. | not-tested |  |  |
| 4 | Read through the component with the virtual cursor (NVDA browse mode / VoiceOver QuickNav), not Tab. | Every piece of information a sighted user gets is reachable, and nothing hidden is read. | not-tested |  |  |
| 5 | Press Tab. | anywhere | not-tested |  |  |
| 6 | Press Enter / Space. | on a submenu trigger | not-tested |  |  |
| 7 | Press Enter. | on a link | not-tested |  |  |
| 8 | Press Escape. | submenu open | not-tested |  |  |
| 9 | Press Escape. | collapsed viewport, panel open | not-tested |  |  |
| 10 | Press ↓. | on a submenu trigger, submenu open | not-tested |  |  |
| 11 | Press ↓ / ↑. | inside an open submenu | not-tested |  |  |
| 12 | Press ↓ / ↑. | on a top-level item | not-tested |  |  |

---

## When every required pairing is complete

1. Tick the manual rows in `docs/patterns/nav.md`, with the date.
2. Record any `does-not-support` as a defect, not as a waiver —
   PRD §12.4 forbids waiving a critical or serious failure.
3. Feed the verdicts into `reports/wcag-checklist/<release>.json`,
   with `method: "expert"` and this file as the `evidenceRef`.

