# ADR-0010 — A change to a rendered ARIA attribute, role or keyboard binding is a breaking change

**Status:** Accepted
**Date:** 2026-12-15
**PRD reference:** §7.11 rule 7, §12.1, BR-03, Appendix D
**Supersedes / superseded by:** —

---

## Context

Semantic versioning asks a library author one question — did this change break
a consumer? — and the industry answer is "did the TypeScript compile?" Under
that reading almost nothing AAL does is breaking. Changing `aria-expanded` to
`aria-pressed`, moving `Home` from "first item" to "first character", dropping
a `role="status"` region, renaming the accessible name of a sort button: none
of them touch a type signature. A consumer upgrading `@aal/components` from
1.2.0 to 1.3.0 would compile, boot, and render.

And their accessibility test suite would fail — or worse, keep passing while
the behaviour it was written to protect quietly changed.

That is the asymmetry this library exists to take seriously. AAL's whole claim
(PRD §1, RQ1) is that WCAG 2.2 AA conformance is a _structural property_ of the
components rather than a quality of a particular release. Consumers are
explicitly invited to depend on it: the Definition of Done requires accessibility
tree snapshots, the docs publish keyboard tables per component, and §7.11 rule 3
forbids consumers from overriding the ARIA that AAL owns — precisely so that
there is exactly one origin for every attribute. Having told consumers that the
rendered accessibility semantics are the contract, shipping a change to them
under a minor version would make that invitation dishonest.

There is a cost. The eight core components implement APG patterns that are
still being clarified upstream, and this project's own divergence register
(`docs/reports/engine-divergences.md`) already holds eleven entries where the
correct markup was not the markup first shipped. Under this rule, _fixing_ any
of those is a major release.

## Decision

**Any change to an ARIA attribute, role, or keyboard binding that AAL renders
is a breaking change and requires a semver-major bump, regardless of whether it
fixes a defect and regardless of whether any TypeScript signature moved.**

Concretely, each of the following is major:

| Change                                                          | Why it breaks a consumer                                                    |
| --------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Adding, removing or renaming a rendered `role`                  | Their `getByRole` queries resolve differently                               |
| Changing which ARIA state an interaction toggles                | Their assertions on `aria-expanded` / `aria-selected` / `aria-checked` fail |
| Changing a key's behaviour in an APG interaction table          | Their keyboard tests, and their users' muscle memory, both break            |
| Changing how an accessible name is computed or derived          | Every `getByRole(role, { name })` query against it fails                    |
| Adding or removing a live region, or changing its politeness    | Announcement assertions, and real screen-reader output, change              |
| Changing focus order, or where focus lands after an interaction | Their focus tests fail; their users lose their place                        |

Purely visual changes, new optional inputs, new components and new secondary
entry points remain minor. Internal refactors that leave the rendered
accessibility tree byte-identical remain patch.

The rule is carried mechanically by Changesets: a changeset describing any of
the above is marked `major`, and `@aal/*` is a **fixed** version group
(`.changeset/config.json`), so all four layers move together. A consumer
therefore reads one version number for the whole library, and a major bump is
an unambiguous instruction to re-run their accessibility tests before upgrading.

## Consequences

**Major versions will be frequent, and that is the intended signal.** AAL will
reach a high major number faster than a library of comparable surface area.
This is not version inflation — it is the honest frequency of a library whose
public contract is its accessibility tree. The alternative, a reassuringly slow
major number, would be achieved only by hiding the changes consumers most need
to know about.

**Accessibility fixes are gated behind a major bump.** A consumer pinned to
`^1` does not automatically receive the fix for a wrong `aria-sort` value. This
is the real cost of the decision, and it is accepted because the opposite — a
minor release that changes what a screen reader says — breaks the consumer
silently, and silence is the worse failure. Severe defects are additionally
announced in the changelog and in the GitHub Release notes rather than relying
on the version number alone.

**The rule needs human judgement at changeset-authoring time.** There is no
automated check that a `minor` changeset did not alter a rendered attribute;
detecting that reliably would mean diffing accessibility-tree snapshots between
releases, which this project does not yet do. Until it does, this ADR is
enforced by review, and the `pattern-spec` documents under `docs/patterns/` are
the reference for what the contract currently says. **This is a known gap, not
a solved problem** — see the open item in §16.3.

**Pre-1.0 does not exempt anything.** The first release is 1.0.0 precisely so
that this rule applies from the beginning; `0.x` semantics, where every change
is nominally allowed to break, would make the contract unstateable during the
period when consumers are first forming expectations about it.

## Alternatives considered

**Treat ARIA changes as minor and document them loudly.** Rejected: the
documentation is read by whoever upgrades deliberately, and the consumers most
at risk are the ones whose dependency bot upgrades for them.

**Separate version lines per layer, so an L4 ARIA fix need not bump L1 tokens.**
Rejected: the layers are composed, not independent — an `@aal/components`
change is frequently a change in the `@aal/primitives` state machine underneath
it. Independent version lines would push the job of working out which
combinations are compatible onto consumers, for the benefit of a smaller
diff in a changelog nobody reads.

**Define "breaking" by the accessibility-tree snapshot diff rather than by
category.** This is the right long-term answer and is the mechanism this ADR's
"known gap" points at. It is not adopted now because the snapshots are
currently captured per-browser in Playwright and are not yet stable enough
across engines (D-003, D-010) to serve as a release gate; a gate that fails on
engine noise would be disabled within a month.
