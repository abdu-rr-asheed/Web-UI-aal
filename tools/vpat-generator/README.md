# VPAT 2.5 / ACR generator (DR-04, US-09)

```bash
npm run vpat -- 1.0.0            # generate
npm run vpat -- 1.0.0 --strict   # refuse to generate an incomplete report
```

Reads `reports/wcag-checklist/<release>.json`, writes
`reports/vpat/aal-<release>-acr.md`.

## What it will not do

A VPAT is a **procurement document**. Somebody will rely on it without reading
the code, which makes it the most consequential artefact this repository
produces and the one most worth refusing to generate carelessly.

- It cannot invent a conformance level. Every row comes from a human verdict.
- A criterion nobody has assessed is reported as **Not Evaluated** — not
  omitted, not defaulted to something flattering. "Not Evaluated" is **not an
  ITI term**; the generated report says so, because a reader who does not know
  the template must not mistake it for one.
- While anything is unevaluated, the report opens with a banner saying it is
  incomplete and must not be used for procurement.
- `--strict` exits non-zero rather than producing such a report at all. Use it
  in the release workflow.

The reasoning: a conformance report whose gaps are invisible is worse than no
report, because it converts an absence of evidence into an appearance of
conformance.

## Current state

`reports/wcag-checklist/1.0.0.json` has **0 of 47** criteria evaluated, so the
report is entirely "Not Evaluated". That is accurate. Filling it in is expert
human review (PRD §13.2) and no tool, including this one, can stand in for it.
