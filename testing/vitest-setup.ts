/**
 * Global Vitest setup for every Angular project (PRD TR-01).
 *
 * Wired via the `setupFiles` option of @angular/build:unit-test in angular.json.
 * Angular's polyfills and TestBed are initialised before this runs.
 */

import { afterEach, expect } from 'vitest';
import { toHaveNoViolations } from 'jest-axe';

/**
 * jest-axe's matcher is runner-agnostic — it is a plain matcher object, not
 * anything Jest-specific — so it registers cleanly on Vitest's expect.
 *
 * The dedicated `vitest-axe` package was evaluated and rejected: it is still at
 * 0.1.0 and unmaintained, and taking an unmaintained dependency for the
 * assertion that carries the project's central conformance claim is a poor
 * trade (PRD §6.5).
 */
expect.extend(toHaveNoViolations);

/**
 * Return `<body>` to a clean state between tests.
 *
 * **Why this is necessary at all.** `@angular/build:unit-test` defaults
 * `--isolate` to **false**, deliberately, "to align with the Karma/Jasmine
 * experience". Spec files in the same worker therefore share one jsdom — and
 * so share one `document.body`. Angular's own TestBed teardown removes the
 * fixture's root element, but it has no opinion about attributes and styles
 * that a service put on `<body>`, because from its point of view nothing did.
 *
 * AAL has three services that legitimately write there: `ScrollLockService`
 * (`overflow`, `padding-inline-end`), `FocusTrapFacade` (`inert` on siblings,
 * and `tabindex="-1"` on `<body>` as the last resort of its focus-restore
 * chain), and the dialog primitive through both. Each is `providedIn: 'root'`,
 * so every TestBed gets a *fresh* instance with zeroed counters while the
 * document it mutates persists.
 *
 * On 2026-12-23 that combination produced
 * `<body style="overflow: hidden; padding-inline-end: 16384px" tabindex="-1">`
 * in a tooltip spec that had never opened a dialog — 1024px of jsdom viewport
 * width times sixteen leaked locks — and failed two unrelated tests on Ubuntu
 * while passing on Windows, because file-to-worker sharding differs.
 *
 * **What this is not.** It is not a substitute for components releasing what
 * they take: the dialog primitive now tears down on destroy, which is the
 * actual fix, and `e2e` exercises the real browser where none of this applies.
 * This hook is the backstop that stops one component's leak from failing
 * another component's test — the failure mode that wastes the most time,
 * because the red test is never the broken one.
 *
 * It restores rather than asserts. An assertion here would be a better
 * detector, but it would also fail whichever test happened to run *after* the
 * leak, which is exactly the misattribution this exists to prevent. A
 * dedicated leak detector belongs in `tools/lint-gate/`, named and scoped, not
 * bolted onto every test in the workspace.
 */
afterEach(() => {
  const body = globalThis.document?.body;
  if (!body) return;

  body.style.removeProperty('overflow');
  body.style.removeProperty('padding-inline-end');
  body.removeAttribute('tabindex');
  body.removeAttribute('inert');
  body.removeAttribute('aria-hidden');

  // `inert` is applied to siblings of a trapped container, walking up the
  // tree — so a leak can land anywhere, not only on <body>.
  for (const el of body.querySelectorAll('[inert]')) el.removeAttribute('inert');
});
