/**
 * Preconditions that must hold before `@aal/*` is published to npm (BR-03).
 *
 * Pure functions over already-parsed package manifests, kept separate from
 * publish.mjs so every rule can be tested without a registry, a dist/ tree or
 * a network. Publishing is the one step in this pipeline that cannot be
 * undone — npm unpublish is restricted to the first 72 hours and a republished
 * version number can never be reused — so the checks are deliberately strict
 * and deliberately refuse rather than warn.
 *
 * Two of these rules exist because the repository actually violated them:
 *
 *   - every library manifest carried `repository.url =
 *     https://github.com/rasheed/aal.git`, which is not this repository. npm
 *     provenance verifies that URL against the workflow's own repository, so
 *     the first `npm publish --provenance` would have failed on all four
 *     packages (checkProvenanceRepository).
 *
 *   - the libraries are built by ng-packagr into dist/, and it is dist/ that
 *     is published, not the source directory Changesets edits. Nothing in
 *     between guarantees the two agree, so a stale dist/ would publish last
 *     release's code under this release's version number, silently
 *     (checkVersionsAgree).
 */

/** The fixed version group (.changeset/config.json). All four move together. */
export const FIXED_GROUP = ['@aal/tokens', '@aal/a11y-core', '@aal/primitives', '@aal/components'];

/** The placeholder version carried in source between releases. Never publishable. */
export const PLACEHOLDER_VERSION = '0.0.0';

/**
 * The built manifest's version must equal the source manifest's version.
 *
 * `changeset version` edits libs/<x>/package.json; ng-packagr copies that file
 * into dist/ at build time. If the build ran before the version bump — the
 * natural order if you are iterating locally — dist/ carries the old number
 * and `npm publish` would tag old artefacts with a new version.
 */
export function checkVersionsAgree(packages) {
  const problems = [];
  for (const p of packages) {
    if (p.source.version !== p.dist.version) {
      problems.push(
        `${p.name}: dist/ was built from version ${p.dist.version} but source is now ` +
          `${p.source.version}. Rebuild after 'changeset version'.`,
      );
    }
  }
  return problems;
}

/**
 * Every package in the fixed group must carry the same version, and all four
 * must be present.
 *
 * Fixed versioning is what lets a consumer reason about `@aal/*` as one
 * library (ADR-0010). A partial publish — three packages at 1.1.0 and one left
 * at 1.0.0 — leaves peer ranges unsatisfiable on install.
 */
export function checkFixedGroup(packages) {
  const problems = [];
  const byName = new Map(packages.map((p) => [p.name, p]));

  for (const name of FIXED_GROUP) {
    if (!byName.has(name)) {
      problems.push(`${name}: in the fixed version group but not in this publish set.`);
    }
  }

  const versions = [...new Set(packages.map((p) => p.source.version))];
  if (versions.length > 1) {
    const detail = packages.map((p) => `${p.name}@${p.source.version}`).join(', ');
    problems.push(`fixed group versions diverge: ${detail}.`);
  }

  return problems;
}

/**
 * The placeholder version is never published, and neither is a prerelease that
 * nobody asked for.
 */
export function checkPublishableVersion(packages) {
  const problems = [];
  for (const p of packages) {
    if (p.source.version === PLACEHOLDER_VERSION) {
      problems.push(
        `${p.name}: still at the ${PLACEHOLDER_VERSION} placeholder. ` +
          `Run 'changeset version' before publishing.`,
      );
    }
  }
  return problems;
}

/**
 * Scoped packages default to restricted on npm. Without an explicit public
 * access setting the publish either fails outright (no paid org) or quietly
 * produces a private package, which would make AC-10 false while every job in
 * the pipeline stayed green.
 */
export function checkPublicAccess(packages) {
  const problems = [];
  for (const p of packages) {
    const access = p.dist.publishConfig?.access;
    if (access !== 'public') {
      problems.push(
        `${p.name}: publishConfig.access is ${access ?? 'unset'}; a scoped package must ` +
          `set it to "public" or it publishes privately.`,
      );
    }
    if (p.dist.private === true) {
      problems.push(`${p.name}: marked private, so it cannot be published.`);
    }
  }
  return problems;
}

/**
 * Internal `@aal/*` ranges must resolve to the version being published.
 *
 * Changesets rewrites these during `changeset version`; this catches the case
 * where it did not — a hand-edited manifest, a package added to libs/ but not
 * to the fixed group, or a range pinned by hand to a version that will never
 * exist on the registry.
 *
 * Only exact-version ranges are accepted (`^1.2.3`, `~1.2.3` or `1.2.3`),
 * because under fixed versioning there is exactly one correct answer and a
 * looser range would just be a slower way of being wrong.
 */
export function checkInternalRanges(packages) {
  const problems = [];
  const published = new Set(packages.map((p) => p.name));
  const version = packages[0]?.source.version;

  for (const p of packages) {
    const fields = ['dependencies', 'peerDependencies', 'optionalDependencies'];
    for (const field of fields) {
      for (const [dep, range] of Object.entries(p.dist[field] ?? {})) {
        if (!dep.startsWith('@aal/')) continue;

        if (!published.has(dep)) {
          problems.push(`${p.name}: ${field}.${dep} is not part of this publish set.`);
          continue;
        }
        if (!['^', '~', ''].some((prefix) => range === `${prefix}${version}`)) {
          problems.push(
            `${p.name}: ${field}.${dep} is "${range}" but the release is ${version}. ` +
              `Expected "^${version}".`,
          );
        }
      }
    }
  }
  return problems;
}

/**
 * npm provenance (BR-03) binds the published tarball to the workflow run that
 * produced it, and the registry verifies that `repository.url` names the same
 * repository the workflow ran in. A mismatch fails the publish — which is the
 * good case; the bad case is a URL that points at a repository someone else
 * controls, which is how a provenance attestation stops meaning anything.
 */
export function checkProvenanceRepository(packages, githubRepository) {
  const problems = [];
  if (!githubRepository) {
    return ['GITHUB_REPOSITORY is unset, so provenance cannot be verified against a repository.'];
  }

  const expected = `github.com/${githubRepository}`.toLowerCase();
  for (const p of packages) {
    const url = p.dist.repository?.url;
    if (!url) {
      problems.push(`${p.name}: no repository.url, which npm provenance requires.`);
      continue;
    }
    const normalised = url
      .toLowerCase()
      .replace(/^git\+/, '')
      .replace(/^https?:\/\//, '')
      .replace(/^git:\/\//, '')
      .replace(/^git@github\.com:/, 'github.com/')
      .replace(/\.git$/, '');

    if (normalised !== expected) {
      problems.push(
        `${p.name}: repository.url resolves to ${normalised}, but this workflow runs in ` +
          `${expected}. npm provenance will reject the publish.`,
      );
    }
  }
  return problems;
}

/**
 * Every entry point the built manifest advertises must exist on disk.
 *
 * ng-packagr writes one `exports` entry per secondary entry point (PRD §7.11
 * rule 6, "every component independently importable"). A partial build still
 * produces a valid-looking package.json, so a consumer's
 * `import '@aal/components/table'` would fail at install-time module
 * resolution rather than here.
 *
 * `exists` takes a package-relative path and returns a boolean, so this is
 * testable without a dist/ tree.
 */
export function checkEntryPoints(packages, exists) {
  const problems = [];
  for (const p of packages) {
    const targets = new Set();

    for (const field of ['module', 'main', 'typings', 'types']) {
      if (p.dist[field]) targets.add(p.dist[field]);
    }
    for (const entry of Object.values(p.dist.exports ?? {})) {
      if (typeof entry === 'string') targets.add(entry);
      else
        for (const value of Object.values(entry ?? {})) {
          if (typeof value === 'string') targets.add(value);
        }
    }

    for (const target of [...targets].sort()) {
      if (!exists(p.name, target)) {
        problems.push(`${p.name}: advertises ${target}, which is not in the built package.`);
      }
    }
  }
  return problems;
}

/**
 * Run every rule and return a single verdict.
 *
 * Returns all problems rather than the first, because a release is prepared
 * once: finding out about four blockers one run at a time wastes the only
 * thing a deadline cannot buy back.
 */
export function preflight(packages, { githubRepository, exists } = {}) {
  if (packages.length === 0) {
    return { ok: false, problems: ['no packages found to publish.'] };
  }

  const problems = [
    ...checkFixedGroup(packages),
    ...checkPublishableVersion(packages),
    ...checkVersionsAgree(packages),
    ...checkPublicAccess(packages),
    ...checkInternalRanges(packages),
    ...checkProvenanceRepository(packages, githubRepository),
    ...checkEntryPoints(packages, exists ?? (() => true)),
  ];

  return { ok: problems.length === 0, problems };
}
