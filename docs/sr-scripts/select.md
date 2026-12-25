# Screen-reader script — select

**Requirement:** TR-09 (MUST) · **Release:** 1.0.0
**Generated:** 2026-12-25 from `docs/patterns/select.md` — do not edit by hand above this line.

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
| 5 | Press Enter. | Opens the listbox. | not-tested |  |  |
| 6 | Press Space. | Opens the listbox. | not-tested |  |  |
| 7 | Press ↓. | Opens the listbox without moving DOM focus or changing selection. | not-tested |  |  |
| 8 | Press ↑. | Opens, moving visual focus to the first option. | not-tested |  |  |
| 9 | Press Alt+↓. | Opens without moving focus. | not-tested |  |  |
| 10 | Press Home. | Opens the listbox at the first option. | not-tested |  |  |
| 11 | Press End. | Opens the listbox at the last option. | not-tested |  |  |
| 12 | Press printable characters. | Opens the listbox and moves visual focus to the first match. | not-tested |  |  |
| 13 | Press Tab. | The combobox is in the tab sequence; the popup and its descendants are excluded. | not-tested |  |  |
| 14 | Press ↓ / ↑. | Move visual focus to the next/previous option. No wrap — focus stays on the last/first. Value unchanged. | not-tested |  |  |
| 15 | Press Home / End. | Move visual focus to the first / last option. | not-tested |  |  |
| 16 | Press PageDown / PageUp. | Move visual focus by 10 options. | not-tested |  |  |
| 17 | Press Enter. | Sets the value to the focused option, closes, returns visual focus to the trigger. | not-tested |  |  |
| 18 | Press Space. | As `Enter`. | not-tested |  |  |
| 19 | Press Tab. | Sets the value, closes, moves focus to the next element. | not-tested |  |  |
| 20 | Press Escape. | Closes without changing the value, visual focus back on the trigger. | not-tested |  |  |
| 21 | Press printable characters. | Typeahead to the first match, 500 ms window. | not-tested |  |  |
| 22 | Press Alt+↑. | Commits the active option, closes, returns visual focus to the trigger. | not-tested |  |  |
| 23 | Press Space / Enter. | Toggles the focused option. | not-tested |  |  |
| 24 | Press Shift+↓ / Shift+↑. | APG: move focus to and _toggle_ that one option. | not-tested |  |  |
| 25 | Press Ctrl+A. | Selects all options. | not-tested |  |  |
| 26 | Press Shift+Space. | Select contiguous range from the last selection to focus. | not-tested |  |  |
| 27 | Press Ctrl+Shift+Home / Ctrl+Shift+End. | Select from focus to the first / last option. | not-tested |  |  |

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
| 5 | Press Enter. | Opens the listbox. | not-tested |  |  |
| 6 | Press Space. | Opens the listbox. | not-tested |  |  |
| 7 | Press ↓. | Opens the listbox without moving DOM focus or changing selection. | not-tested |  |  |
| 8 | Press ↑. | Opens, moving visual focus to the first option. | not-tested |  |  |
| 9 | Press Alt+↓. | Opens without moving focus. | not-tested |  |  |
| 10 | Press Home. | Opens the listbox at the first option. | not-tested |  |  |
| 11 | Press End. | Opens the listbox at the last option. | not-tested |  |  |
| 12 | Press printable characters. | Opens the listbox and moves visual focus to the first match. | not-tested |  |  |
| 13 | Press Tab. | The combobox is in the tab sequence; the popup and its descendants are excluded. | not-tested |  |  |
| 14 | Press ↓ / ↑. | Move visual focus to the next/previous option. No wrap — focus stays on the last/first. Value unchanged. | not-tested |  |  |
| 15 | Press Home / End. | Move visual focus to the first / last option. | not-tested |  |  |
| 16 | Press PageDown / PageUp. | Move visual focus by 10 options. | not-tested |  |  |
| 17 | Press Enter. | Sets the value to the focused option, closes, returns visual focus to the trigger. | not-tested |  |  |
| 18 | Press Space. | As `Enter`. | not-tested |  |  |
| 19 | Press Tab. | Sets the value, closes, moves focus to the next element. | not-tested |  |  |
| 20 | Press Escape. | Closes without changing the value, visual focus back on the trigger. | not-tested |  |  |
| 21 | Press printable characters. | Typeahead to the first match, 500 ms window. | not-tested |  |  |
| 22 | Press Alt+↑. | Commits the active option, closes, returns visual focus to the trigger. | not-tested |  |  |
| 23 | Press Space / Enter. | Toggles the focused option. | not-tested |  |  |
| 24 | Press Shift+↓ / Shift+↑. | APG: move focus to and _toggle_ that one option. | not-tested |  |  |
| 25 | Press Ctrl+A. | Selects all options. | not-tested |  |  |
| 26 | Press Shift+Space. | Select contiguous range from the last selection to focus. | not-tested |  |  |
| 27 | Press Ctrl+Shift+Home / Ctrl+Shift+End. | Select from focus to the first / last option. | not-tested |  |  |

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
| 5 | Press Enter. | Opens the listbox. | not-tested |  |  |
| 6 | Press Space. | Opens the listbox. | not-tested |  |  |
| 7 | Press ↓. | Opens the listbox without moving DOM focus or changing selection. | not-tested |  |  |
| 8 | Press ↑. | Opens, moving visual focus to the first option. | not-tested |  |  |
| 9 | Press Alt+↓. | Opens without moving focus. | not-tested |  |  |
| 10 | Press Home. | Opens the listbox at the first option. | not-tested |  |  |
| 11 | Press End. | Opens the listbox at the last option. | not-tested |  |  |
| 12 | Press printable characters. | Opens the listbox and moves visual focus to the first match. | not-tested |  |  |
| 13 | Press Tab. | The combobox is in the tab sequence; the popup and its descendants are excluded. | not-tested |  |  |
| 14 | Press ↓ / ↑. | Move visual focus to the next/previous option. No wrap — focus stays on the last/first. Value unchanged. | not-tested |  |  |
| 15 | Press Home / End. | Move visual focus to the first / last option. | not-tested |  |  |
| 16 | Press PageDown / PageUp. | Move visual focus by 10 options. | not-tested |  |  |
| 17 | Press Enter. | Sets the value to the focused option, closes, returns visual focus to the trigger. | not-tested |  |  |
| 18 | Press Space. | As `Enter`. | not-tested |  |  |
| 19 | Press Tab. | Sets the value, closes, moves focus to the next element. | not-tested |  |  |
| 20 | Press Escape. | Closes without changing the value, visual focus back on the trigger. | not-tested |  |  |
| 21 | Press printable characters. | Typeahead to the first match, 500 ms window. | not-tested |  |  |
| 22 | Press Alt+↑. | Commits the active option, closes, returns visual focus to the trigger. | not-tested |  |  |
| 23 | Press Space / Enter. | Toggles the focused option. | not-tested |  |  |
| 24 | Press Shift+↓ / Shift+↑. | APG: move focus to and _toggle_ that one option. | not-tested |  |  |
| 25 | Press Ctrl+A. | Selects all options. | not-tested |  |  |
| 26 | Press Shift+Space. | Select contiguous range from the last selection to focus. | not-tested |  |  |
| 27 | Press Ctrl+Shift+Home / Ctrl+Shift+End. | Select from focus to the first / last option. | not-tested |  |  |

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
| 5 | Press Enter. | Opens the listbox. | not-tested |  |  |
| 6 | Press Space. | Opens the listbox. | not-tested |  |  |
| 7 | Press ↓. | Opens the listbox without moving DOM focus or changing selection. | not-tested |  |  |
| 8 | Press ↑. | Opens, moving visual focus to the first option. | not-tested |  |  |
| 9 | Press Alt+↓. | Opens without moving focus. | not-tested |  |  |
| 10 | Press Home. | Opens the listbox at the first option. | not-tested |  |  |
| 11 | Press End. | Opens the listbox at the last option. | not-tested |  |  |
| 12 | Press printable characters. | Opens the listbox and moves visual focus to the first match. | not-tested |  |  |
| 13 | Press Tab. | The combobox is in the tab sequence; the popup and its descendants are excluded. | not-tested |  |  |
| 14 | Press ↓ / ↑. | Move visual focus to the next/previous option. No wrap — focus stays on the last/first. Value unchanged. | not-tested |  |  |
| 15 | Press Home / End. | Move visual focus to the first / last option. | not-tested |  |  |
| 16 | Press PageDown / PageUp. | Move visual focus by 10 options. | not-tested |  |  |
| 17 | Press Enter. | Sets the value to the focused option, closes, returns visual focus to the trigger. | not-tested |  |  |
| 18 | Press Space. | As `Enter`. | not-tested |  |  |
| 19 | Press Tab. | Sets the value, closes, moves focus to the next element. | not-tested |  |  |
| 20 | Press Escape. | Closes without changing the value, visual focus back on the trigger. | not-tested |  |  |
| 21 | Press printable characters. | Typeahead to the first match, 500 ms window. | not-tested |  |  |
| 22 | Press Alt+↑. | Commits the active option, closes, returns visual focus to the trigger. | not-tested |  |  |
| 23 | Press Space / Enter. | Toggles the focused option. | not-tested |  |  |
| 24 | Press Shift+↓ / Shift+↑. | APG: move focus to and _toggle_ that one option. | not-tested |  |  |
| 25 | Press Ctrl+A. | Selects all options. | not-tested |  |  |
| 26 | Press Shift+Space. | Select contiguous range from the last selection to focus. | not-tested |  |  |
| 27 | Press Ctrl+Shift+Home / Ctrl+Shift+End. | Select from focus to the first / last option. | not-tested |  |  |

---

## When every required pairing is complete

1. Tick the manual rows in `docs/patterns/select.md`, with the date.
2. Record any `does-not-support` as a defect, not as a waiver —
   PRD §12.4 forbids waiving a critical or serious failure.
3. Feed the verdicts into `reports/wcag-checklist/<release>.json`,
   with `method: "expert"` and this file as the `evidenceRef`.

