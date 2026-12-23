import { readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { StorybookConfig } from '@storybook/angular-vite';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * Map every `@aal/*` specifier to SOURCE.
 *
 * Without this, Vite resolves `@aal/primitives/tabs` to the built FESM bundle
 * in `dist/`, which imports a bare `@aal/a11y-core` that Rolldown then cannot
 * resolve — so the build fails for any story whose component composes an L3
 * primitive. That is most of the library, and it is why Button was for a long
 * time the only component with a Storybook page: it is one of the few that
 * imports no primitive.
 *
 * The aliases are generated from the directory layout rather than listed, so a
 * new secondary entry point cannot be added and silently left unmapped.
 */
const entryPoints = (layer: string) =>
  readdirSync(resolve(ROOT, 'libs', layer), { withFileTypes: true })
    .filter((e) => e.isDirectory() && e.name !== 'src')
    .map((e) => e.name);

const aalAliases = () => {
  const alias: Record<string, string> = {};

  for (const layer of ['primitives', 'components']) {
    for (const entry of entryPoints(layer)) {
      alias[`@aal/${layer}/${entry}`] = resolve(ROOT, 'libs', layer, entry, 'src/public-api.ts');
    }
    alias[`@aal/${layer}`] = resolve(ROOT, 'libs', layer, 'src/public-api.ts');
  }

  alias['@aal/a11y-core'] = resolve(ROOT, 'libs/a11y-core/src/public-api.ts');
  alias['@aal/tokens'] = resolve(ROOT, 'libs/tokens/src/public-api.ts');
  return alias;
};

/**
 * Storybook configuration (PRD DR-01, DR-02).
 *
 * Framework note: `@storybook/angular-vite`, NOT `@storybook/angular` as PRD
 * §6.7 originally specified. The latter still depends on the legacy
 * @angular-devkit/build-angular webpack builder, which npm resolves to v21 and
 * conflicts with this workspace's Angular 22. The Vite framework peers directly
 * on @angular/build, which is what Angular 22 actually ships. See PRD §19.9.
 *
 * Storybook is the primary documentation surface AND the Lighthouse audit
 * target, so addon-a11y is not optional decoration here — it is how DR-01's
 * "live axe panel per component" requirement is met.
 */
const config: StorybookConfig = {
  stories: [
    '../libs/components/**/*.mdx',
    '../libs/components/**/*.stories.@(ts|mdx)',
    '../libs/primitives/**/*.stories.@(ts|mdx)',
    '../docs/**/*.mdx',
  ],

  addons: [
    '@storybook/addon-docs',
    {
      name: '@storybook/addon-a11y',
      options: {
        // Same rule set as the unit and E2E gates (testing/a11y.ts), so a
        // component cannot look green in the docs panel while failing CI.
        test: 'error',
      },
    },
  ],

  framework: {
    name: '@storybook/angular-vite',
    options: {
      // Compodoc feeds the autodocs API tables DR-01 requires (PRD §6.7).
      enableCompodoc: true,
    },
  },

  staticDirs: [{ from: '../libs/tokens/src/styles', to: '/tokens' }],

  typescript: {
    // Autodocs generates the API tables required by DR-01 from the TypeScript
    // types, which is why the public API has to be honestly typed (PRD §7.11).
    check: false,
  },

  docs: { defaultName: 'Overview' },

  viteFinal: (config) => ({
    ...config,
    resolve: {
      ...config.resolve,
      // Longest specifier first, so `@aal/components/table` is not swallowed
      // by the `@aal/components` entry.
      alias: { ...aalAliases(), ...(config.resolve?.alias as object) },
    },
  }),

  // NFR-08 — this repository does not phone home, and that includes its tooling.
  core: { disableTelemetry: true },
};

export default config;
