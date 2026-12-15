# Releasing `@aal/*`

Requirement: **BR-03** — releases are automated, semantically versioned and
published to npm with provenance attestation. Workflow: `.github/workflows/release.yml`.

## The short version

1. Every change that affects a consumer ships with a changeset.
2. Merging to `main` opens a **Version Packages** PR.
3. Merging _that_ PR publishes.

Nothing is published by hand, and nothing is published from a developer machine.

A push to `main` that carries no changeset does nothing at all: `release.yml`
decides its mode before it installs anything, so ordinary commits cost one
checkout. It publishes only when `.changeset/` is empty, the version has moved
off the `0.0.0` placeholder, **and** no git tag exists for it yet — so a re-run
or a force-push cannot republish a version.

## 1. Write the changeset

```bash
npx changeset
```

Pick the packages, pick the bump, write one sentence a consumer would
understand. The file lands in `.changeset/` and is committed with the change.

**Choosing the bump is the part that matters.** Read
[ADR-0010](decisions/ADR-0010-aria-and-keyboard-changes-are-semver-major.md)
before choosing anything other than `major` for a change that touches rendered
accessibility semantics. The short form of that rule:

| You changed                                                              | Bump      |
| ------------------------------------------------------------------------ | --------- |
| A rendered `role`, ARIA attribute, or which state an interaction toggles | **major** |
| A key's behaviour in an APG interaction table                            | **major** |
| How an accessible name is derived, or where focus lands                  | **major** |
| A live region's existence or politeness                                  | **major** |
| A new component, entry point, or optional input                          | minor     |
| Styling, docs, or a refactor with a byte-identical accessibility tree    | patch     |

`@aal/tokens`, `@aal/a11y-core`, `@aal/primitives` and `@aal/components` are a
**fixed** version group, so they always publish together at one version. A
changeset naming one of them moves all four.

## 2. Merge to `main`

`release.yml` sees pending changesets, rebuilds, re-runs the gate, and opens or
updates a PR titled **chore(release): version packages**. That PR contains only
the version bumps and the generated `CHANGELOG.md` entries. Review the
changelog as prose — it is what consumers read.

## 3. Merge the Version Packages PR

Now `.changeset/` is empty and the versions have moved, so the same workflow
takes the other branch: build → gate → axe audit → `npm publish --provenance` →
git tags → GitHub Release with the audit artefacts attached.

## What the publish refuses to do

`tools/release/publish.mjs` runs `preflight.mjs` first and publishes nothing if
any rule fails. Each rule exists because the failure is real and silent:

| Refusal                                          | What it prevents                                           |
| ------------------------------------------------ | ---------------------------------------------------------- |
| `dist/` version ≠ source version                 | Publishing last release's code under this release's number |
| Any package still at `0.0.0`                     | Publishing the placeholder main carries between releases   |
| Fixed-group versions diverge                     | Peer ranges that cannot resolve on install                 |
| An `@aal/*` range that is not `^<this version>`  | A consumer install that cannot be satisfied                |
| `publishConfig.access` not `public`              | A scoped package published privately while CI stays green  |
| An advertised entry point missing from the build | `import '@aal/components/table'` failing at the consumer   |
| `repository.url` ≠ this repository               | npm rejecting the provenance attestation                   |

That last one was not hypothetical: every library manifest in this repository
pointed at `github.com/rasheed/aal` until 2026-12-15, so the first
`--provenance` publish would have failed on all four packages.

## Rehearsing

`workflow_dispatch` on `release.yml` runs the publish in `--dry-run`: npm packs
each tarball and validates it, and contacts the registry for nothing.

Dispatch it **on the `changeset-release/main` branch**, not on `main`.
Preflight correctly refuses to rehearse a release of the `0.0.0` placeholder,
so a dispatch on `main` fails by design.

Locally:

```powershell
npm run build
$env:GITHUB_REPOSITORY = "abdu-rr-asheed/Web-UI-aal"; node tools/release/publish.mjs --dry-run
```

## Secrets and permissions

| Name                   | Where             | Why                                                                  |
| ---------------------- | ----------------- | -------------------------------------------------------------------- |
| `NPM_TOKEN`            | repository secret | npm automation token with publish rights on the `@aal` scope         |
| `id-token: write`      | job permission    | OIDC; this is what makes `--provenance` possible. No secret involved |
| `contents: write`      | job permission    | git tags and the GitHub Release                                      |
| `pull-requests: write` | job permission    | the Version Packages PR                                              |

Provenance needs **no** signing key. The attestation is produced by the npm CLI
from the OIDC token GitHub mints for the job, and the registry verifies it
against `repository.url` — which is why preflight checks that field.

## Status

The workflow has never run a real publish. `NPM_TOKEN` is not configured and
the `@aal` scope is not registered, so the publish path is verified only as far
as `npm publish --dry-run` on a developer machine (all four tarballs pack and
validate at 1.0.0). Everything after the publish step — tagging, the GitHub
Release, artefact attachment — is unexercised.
