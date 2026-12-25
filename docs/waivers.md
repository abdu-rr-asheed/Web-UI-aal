# Accessibility waivers

**Policy:** PRD §12.4 · **Referenced by:** ENGINEERING.md, `.github/workflows/pr-validate.yml`
**Last reviewed:** 2026-12-23

---

## Current status: **no active waivers**

Nothing in AAL is currently shipping with a waived accessibility finding. This
file exists anyway, for two reasons.

The first is that PRD §12.4 and ENGINEERING.md both instruct a contributor to file a
waiver here rather than weaken a gate, and an instruction pointing at a file
that does not exist is an instruction nobody can follow. Under deadline
pressure, the path of least resistance then becomes editing the gate instead —
which is the exact failure the policy was written to prevent.

The second is that an empty waiver register is itself a result. "Zero waivers"
is only meaningful if the register was there to be used and went unused.
A register created at the end, after the fact, proves nothing.

---

## What may and may not be waived

| Impact           | Waivable?                                                                                         |
| ---------------- | ------------------------------------------------------------------------------------------------- |
| **critical**     | **Never.** Must be fixed.                                                                         |
| **serious**      | **Never.** Must be fixed.                                                                         |
| moderate         | Yes, with a complete entry below                                                                  |
| minor            | Yes, with a complete entry below                                                                  |
| axe `incomplete` | Yes — these are "needs review", not findings. A waiver records the human review that resolved it. |

The critical/serious exclusion is absolute. It is not a default that a senior
reviewer may override, and there is no escalation path: the only way past a
critical or serious violation is to fix it. PRD §12.4.

A waiver is also **not** a way to record a known limitation. If a component
does not implement part of a pattern, that belongs in its
`docs/patterns/<component>.md` verification table as an open row, not here.
This register is only for findings that an automated gate raises and that a
human has decided not to act on.

---

## Required fields

Every entry needs all of these. An entry missing any field is not a waiver and
the gate failure it refers to must be fixed instead.

| Field                   | Meaning                                                                                                                                                      |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Rule ID**             | The engine's own identifier — e.g. `color-contrast`, `aria-allowed-attr`. Name the engine too, since axe and Pa11y use different IDs for overlapping checks. |
| **Component and state** | Not just the component. "Tooltip" is not enough; "Tooltip, open, on a dark surface" is.                                                                      |
| **WCAG SC**             | The success criterion the rule maps to, cross-checked against PRD Appendix B.                                                                                |
| **Justification**       | Why this is not a barrier for a real user. Written as an argument, not an assertion — "decorative" is a claim, not a justification.                          |
| **Reviewer**            | A person.                                                                                                                                                    |
| **Date**                | When it was granted.                                                                                                                                         |
| **Re-review date**      | When it expires. A waiver without an expiry is a permanent exemption under another name.                                                                     |

### Template

```markdown
### W-00N — <short title>

| Field                   | Value                         |
| ----------------------- | ----------------------------- |
| **Rule ID**             | `rule-id` (engine)            |
| **Impact**              | moderate / minor / incomplete |
| **Component and state** |                               |
| **WCAG SC**             |                               |
| **Reviewer**            |                               |
| **Granted**             | YYYY-MM-DD                    |
| **Re-review by**        | YYYY-MM-DD                    |

**Justification**

<Why a real user is not barred by this. Say what was checked by hand, and how.>

**What would revoke it**

<The change that would make this waiver wrong.>
```

---

## Register

_No entries._

---

## Related, but not waivers

Two other registers exist and are deliberately kept separate, because merging
them would make the waiver count meaningless:

- **`docs/reports/engine-divergences.md`** — where two engines, or two
  browsers, disagree about the same markup. Eleven entries. These are findings
  about the _tools_, not exemptions for the library.
- **The verification tables in `docs/patterns/*.md`** — per-component rows that
  are unimplemented, untested or failing. Several are open. They are tracked
  work, not accepted risk.
