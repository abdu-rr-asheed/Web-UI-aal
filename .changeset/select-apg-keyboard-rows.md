---
'@aal/primitives': major
'@aal/components': major
---

`AalSelect` now follows the APG select-only combobox example on three keyboard
rows it previously diverged from (ADR-0012).

| Key                             | Was                                                                     | Now                                                             |
| ------------------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------- |
| `Home` / `End`, collapsed       | Selected the first/last option **silently, with the popup shut**        | Opens the listbox at that option                                |
| Printable characters, collapsed | Selected the first match silently                                       | Opens the listbox at the match                                  |
| `Alt+↑`, open                   | Unimplemented — fell through to a plain `↑` and moved the active option | Commits the active option, closes, returns focus to the trigger |

The first two changed the control's value on a keypress with nothing visible
altered but the trigger's own text, and nothing announced — an **SC 3.2.2 On
Input** question as well as an APG divergence. A code comment cited "APG
behaviour" for it; no APG page describes selecting while closed. The pattern
permits only "optionally moves **focus**", and the example opens the listbox.

**Major under ADR-0010** — rendered keyboard bindings change. A consumer whose
tests assert that typing into a closed select commits a value will fail, and
should: that behaviour was wrong.

Collapsed `↑` is deliberately unchanged. The pattern says focus the last
option, the example says the first, and AAL opens on the _selected_ option —
a third behaviour, and the one a native `<select>` gives. Moving the user's
starting point away from their current value buys no accessibility gain.
Recorded in ADR-0012 as a knowing divergence from both.
