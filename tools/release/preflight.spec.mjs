import { describe, it, expect } from 'vitest';
import {
  FIXED_GROUP,
  checkEntryPoints,
  checkFixedGroup,
  checkInternalRanges,
  checkProvenanceRepository,
  checkPublicAccess,
  checkPublishableVersion,
  checkVersionsAgree,
  preflight,
} from './preflight.mjs';

const REPO = 'abdu-rr-asheed/Web-UI-aal';

/** A manifest pair that passes every rule, so each test can break exactly one thing. */
function pkg(name, overrides = {}) {
  const version = overrides.version ?? '1.2.0';
  const dist = {
    name,
    version,
    publishConfig: { access: 'public' },
    repository: { type: 'git', url: `git+https://github.com/${REPO}.git` },
    module: 'fesm2022/bundle.mjs',
    typings: 'types/bundle.d.ts',
    ...(overrides.dist ?? {}),
  };
  return {
    name,
    source: { name, version, ...(overrides.source ?? {}) },
    dist,
  };
}

/** The four packages of the fixed group, all healthy. */
function healthySet(version = '1.2.0') {
  return FIXED_GROUP.map((name) =>
    pkg(name, {
      version,
      dist:
        name === '@aal/components'
          ? { peerDependencies: { '@angular/core': '^22.0.0', '@aal/tokens': `^${version}` } }
          : {},
    }),
  );
}

const allExist = () => true;

describe('checkVersionsAgree — dist/ must be built from the version being published', () => {
  it('accepts a dist built from the current source version', () => {
    expect(checkVersionsAgree(healthySet())).toEqual([]);
  });

  it('rejects a dist built before the version bump', () => {
    const packages = healthySet();
    packages[0].dist.version = '1.1.0';
    const problems = checkVersionsAgree(packages);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('@aal/tokens');
    expect(problems[0]).toContain('1.1.0');
    expect(problems[0]).toContain('1.2.0');
  });

  it('reports every stale package, not just the first', () => {
    const packages = healthySet();
    packages[0].dist.version = '1.1.0';
    packages[2].dist.version = '1.0.0';
    expect(checkVersionsAgree(packages)).toHaveLength(2);
  });
});

describe('checkFixedGroup — the four packages move together', () => {
  it('accepts the complete group at one version', () => {
    expect(checkFixedGroup(healthySet())).toEqual([]);
  });

  it('rejects a publish set missing a member of the group', () => {
    const packages = healthySet().filter((p) => p.name !== '@aal/primitives');
    const problems = checkFixedGroup(packages);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('@aal/primitives');
  });

  it('rejects divergent versions inside the group', () => {
    const packages = healthySet();
    packages[3].source.version = '1.3.0';
    const problems = checkFixedGroup(packages);
    expect(problems.some((p) => p.includes('diverge'))).toBe(true);
  });
});

describe('checkPublishableVersion — the placeholder is never released', () => {
  it('accepts a real version', () => {
    expect(checkPublishableVersion(healthySet())).toEqual([]);
  });

  it('rejects the 0.0.0 placeholder carried between releases', () => {
    const problems = checkPublishableVersion(healthySet('0.0.0'));
    expect(problems).toHaveLength(4);
    expect(problems[0]).toContain('changeset version');
  });
});

describe('checkPublicAccess — a scoped package must opt in to being public', () => {
  it('accepts publishConfig.access = public', () => {
    expect(checkPublicAccess(healthySet())).toEqual([]);
  });

  it('rejects an unset access, which npm would treat as restricted', () => {
    const packages = healthySet();
    delete packages[1].dist.publishConfig;
    const problems = checkPublicAccess(packages);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('publishes privately');
  });

  it('rejects a package marked private', () => {
    const packages = healthySet();
    packages[1].dist.private = true;
    expect(checkPublicAccess(packages).some((p) => p.includes('marked private'))).toBe(true);
  });
});

describe('checkInternalRanges — @aal ranges must resolve to this release', () => {
  it('accepts a caret range on the release version', () => {
    expect(checkInternalRanges(healthySet())).toEqual([]);
  });

  it('accepts tilde and exact ranges too', () => {
    const packages = healthySet();
    packages[3].dist.peerDependencies['@aal/tokens'] = '~1.2.0';
    expect(checkInternalRanges(packages)).toEqual([]);
    packages[3].dist.peerDependencies['@aal/tokens'] = '1.2.0';
    expect(checkInternalRanges(packages)).toEqual([]);
  });

  it('rejects a stale range left pointing at the placeholder', () => {
    const packages = healthySet();
    packages[3].dist.peerDependencies['@aal/tokens'] = '^0.0.0';
    const problems = checkInternalRanges(packages);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('^1.2.0');
  });

  it('rejects an @aal dependency that is not in the publish set', () => {
    const packages = healthySet();
    packages[3].dist.peerDependencies['@aal/charts'] = '^1.2.0';
    const problems = checkInternalRanges(packages);
    expect(problems.some((p) => p.includes('not part of this publish set'))).toBe(true);
  });

  it('ignores third-party ranges', () => {
    const packages = healthySet();
    packages[3].dist.peerDependencies['@angular/cdk'] = '^22.0.0';
    expect(checkInternalRanges(packages)).toEqual([]);
  });
});

describe('checkProvenanceRepository — the attestation must name this repository', () => {
  it('accepts the git+https form npm writes', () => {
    expect(checkProvenanceRepository(healthySet(), REPO)).toEqual([]);
  });

  it('accepts the ssh and bare forms of the same repository', () => {
    for (const url of [
      `git@github.com:${REPO}.git`,
      `https://github.com/${REPO}`,
      `git://github.com/${REPO}.git`,
    ]) {
      const packages = healthySet();
      for (const p of packages) p.dist.repository = { type: 'git', url };
      expect(checkProvenanceRepository(packages, REPO)).toEqual([]);
    }
  });

  it('is case-insensitive, as GitHub repository names are', () => {
    const packages = healthySet();
    expect(checkProvenanceRepository(packages, REPO.toUpperCase())).toEqual([]);
  });

  // The defect this rule was written for: every manifest in this repository
  // pointed at github.com/rasheed/aal, which is not where the workflow runs.
  it('rejects the wrong repository, which is what the manifests actually carried', () => {
    const packages = healthySet();
    for (const p of packages) {
      p.dist.repository = { type: 'git', url: 'https://github.com/rasheed/aal.git' };
    }
    const problems = checkProvenanceRepository(packages, REPO);
    expect(problems).toHaveLength(4);
    expect(problems[0]).toContain('github.com/rasheed/aal');
    expect(problems[0]).toContain('provenance will reject');
  });

  it('rejects a manifest with no repository at all', () => {
    const packages = healthySet();
    delete packages[0].dist.repository;
    expect(checkProvenanceRepository(packages, REPO)[0]).toContain('no repository.url');
  });

  it('refuses to pass when GITHUB_REPOSITORY is unset', () => {
    expect(checkProvenanceRepository(healthySet(), undefined)).toHaveLength(1);
    expect(checkProvenanceRepository(healthySet(), '')[0]).toContain('GITHUB_REPOSITORY is unset');
  });
});

describe('checkEntryPoints — every advertised entry point is in the tarball', () => {
  it('accepts a package whose files are all present', () => {
    expect(checkEntryPoints(healthySet(), allExist)).toEqual([]);
  });

  it('checks each secondary entry point, not only the primary', () => {
    const packages = healthySet();
    packages[3].dist.exports = {
      '.': { types: './types/a.d.ts', default: './fesm2022/a.mjs' },
      './table': { types: './types/table.d.ts', default: './fesm2022/table.mjs' },
    };
    const missing = new Set(['./fesm2022/table.mjs']);
    const problems = checkEntryPoints(packages, (_name, target) => !missing.has(target));
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('./fesm2022/table.mjs');
  });

  it('handles string-valued exports as well as condition maps', () => {
    const packages = healthySet();
    packages[0].dist.exports = { './package.json': './package.json' };
    expect(checkEntryPoints(packages, (_n, t) => t !== './package.json')[0]).toContain(
      './package.json',
    );
  });

  it('reports a missing primary bundle', () => {
    const problems = checkEntryPoints(healthySet(), (_n, t) => t !== 'fesm2022/bundle.mjs');
    expect(problems).toHaveLength(4);
  });
});

describe('preflight — the single verdict the release job reads', () => {
  it('passes a healthy publish set', () => {
    const result = preflight(healthySet(), { githubRepository: REPO, exists: allExist });
    expect(result).toEqual({ ok: true, problems: [] });
  });

  it('refuses an empty publish set rather than reporting success', () => {
    const result = preflight([], { githubRepository: REPO, exists: allExist });
    expect(result.ok).toBe(false);
    expect(result.problems[0]).toContain('no packages');
  });

  it('reports every blocker in one run, not the first one found', () => {
    const packages = healthySet('0.0.0');
    packages[0].dist.version = '0.9.0';
    for (const p of packages) p.dist.repository = { url: 'https://github.com/rasheed/aal.git' };

    const result = preflight(packages, { githubRepository: REPO, exists: allExist });
    expect(result.ok).toBe(false);
    expect(result.problems.some((p) => p.includes('placeholder'))).toBe(true);
    expect(result.problems.some((p) => p.includes('Rebuild after'))).toBe(true);
    expect(result.problems.some((p) => p.includes('provenance will reject'))).toBe(true);
  });

  it('defaults to trusting the filesystem only when no exists() is supplied', () => {
    const result = preflight(healthySet(), { githubRepository: REPO });
    expect(result.ok).toBe(true);
  });
});
