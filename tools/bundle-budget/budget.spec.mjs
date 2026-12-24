import { describe, it, expect } from 'vitest';
import { BUDGETS, assess, budgetFor, formatBytes, formatLine, report } from './budget.mjs';

const KB = 1024;
const entry = (overrides = {}) => ({
  package: '@aal/components',
  entry: 'button',
  minified: 8 * KB,
  gzip: 3 * KB,
  ...overrides,
});

describe('budgetFor — only what the PRD actually states', () => {
  it('budgets a styled component entry point at 6 KB (NFR-02)', () => {
    expect(budgetFor(entry())).toBe(6 * KB);
  });

  it('budgets @aal/a11y-core at 12 KB, separately', () => {
    expect(budgetFor(entry({ package: '@aal/a11y-core', entry: 'index' }))).toBe(12 * KB);
  });

  it('returns null for primitives and tokens, which the PRD does not budget', () => {
    // Inventing a threshold and calling it a requirement would be worse than
    // having none. They are measured and reported; they cannot fail the gate.
    expect(budgetFor(entry({ package: '@aal/primitives', entry: 'listbox' }))).toBeNull();
    expect(budgetFor(entry({ package: '@aal/tokens', entry: 'index' }))).toBeNull();
  });
});

describe('assess — one entry point, judged', () => {
  it('passes a component comfortably inside its budget', () => {
    const result = assess(entry({ gzip: 3 * KB }));
    expect(result.status).toBe('ok');
    expect(result.headroom).toBe(3 * KB);
  });

  it('WARNS when a component passes 90% of its budget', () => {
    // 5.5 KB passes, and is one feature away from failing. The person who adds
    // that feature should not be the first to discover it.
    const result = assess(entry({ gzip: 5.5 * KB }));
    expect(result.status).toBe('near');
    expect(result.headroom).toBeGreaterThan(0);
  });

  it('does not warn at exactly 90%', () => {
    expect(assess(entry({ gzip: 6 * KB * 0.9 })).status).toBe('ok');
  });

  it('FAILS a component over budget', () => {
    const result = assess(entry({ gzip: 7 * KB }));
    expect(result.status).toBe('over');
    expect(result.headroom).toBeLessThan(0);
  });

  it('admits a component sitting exactly ON the limit, but warns about it', () => {
    // The budget is "≤ 6 KB", so 6144 bytes is within it and must not fail the
    // gate. It is still past the 90% line, so it warns — which is right: a
    // component with zero headroom is one character from breaking the build.
    const result = assess(entry({ gzip: 6 * KB }));
    expect(result.status).toBe('near');
    expect(result.headroom).toBe(0);
    expect(report([entry({ gzip: 6 * KB })]).ok).toBe(true);
  });

  it('marks an unbudgeted entry point without judging it', () => {
    const result = assess(entry({ package: '@aal/primitives', gzip: 99 * KB }));
    expect(result.status).toBe('unbudgeted');
    expect(result.limit).toBeNull();
    expect(result.headroom).toBeNull();
  });
});

describe('report — the verdict the gate reads', () => {
  it('passes when everything is inside budget', () => {
    const result = report([entry(), entry({ entry: 'dialog', gzip: 2 * KB })]);
    expect(result.ok).toBe(true);
    expect(result.over).toEqual([]);
  });

  it('fails on a single over-budget entry point', () => {
    const result = report([entry(), entry({ entry: 'table', gzip: 9 * KB })]);
    expect(result.ok).toBe(false);
    expect(result.over.map((e) => e.entry)).toEqual(['table']);
  });

  it('does NOT fail on a near-budget entry point', () => {
    // A budget that fails at 90% is a 5.4 KB budget wearing a 6 KB label.
    const result = report([entry({ gzip: 5.8 * KB })]);
    expect(result.ok).toBe(true);
    expect(result.near).toHaveLength(1);
  });

  it('cannot be failed by an unbudgeted layer, however large', () => {
    const result = report([entry({ package: '@aal/primitives', gzip: 500 * KB })]);
    expect(result.ok).toBe(true);
  });

  it('orders widest first, so the thing to look at is the first line', () => {
    const result = report([
      entry({ entry: 'small', gzip: 1 * KB }),
      entry({ entry: 'large', gzip: 5 * KB }),
      entry({ entry: 'middling', gzip: 3 * KB }),
    ]);
    expect(result.entries.map((e) => e.entry)).toEqual(['large', 'middling', 'small']);
  });

  it('totals every entry point, budgeted or not', () => {
    const result = report([
      entry({ gzip: 2 * KB }),
      entry({ package: '@aal/primitives', gzip: 1 * KB }),
    ]);
    expect(result.total).toBe(3 * KB);
  });

  it('reports every over-budget entry, not just the first', () => {
    const result = report([
      entry({ entry: 'a', gzip: 7 * KB }),
      entry({ entry: 'b', gzip: 8 * KB }),
      entry({ entry: 'c', gzip: 1 * KB }),
    ]);
    expect(result.over).toHaveLength(2);
  });
});

describe('formatting', () => {
  it('always shows one decimal, so a column lines up', () => {
    expect(formatBytes(6 * KB)).toBe('6.0 KB');
    expect(formatBytes(1536)).toBe('1.5 KB');
  });

  it('names the entry point and both figures', () => {
    const line = formatLine(assess(entry({ entry: 'table', gzip: 4 * KB })));
    expect(line).toContain('@aal/components/table');
    expect(line).toContain('4.0 KB');
    expect(line).toContain('6.0 KB');
  });

  it('drops the redundant /index on a package root', () => {
    const line = formatLine(assess(entry({ package: '@aal/a11y-core', entry: 'index' })));
    expect(line).toContain('@aal/a11y-core');
    expect(line).not.toContain('/index');
  });

  it('shows a dash rather than a fake limit for an unbudgeted entry', () => {
    const line = formatLine(assess(entry({ package: '@aal/tokens', entry: 'index' })));
    expect(line).toContain('—');
  });
});

describe('the budgets themselves match PRD NFR-02', () => {
  it('is 6 KB per styled component and 12 KB for the core', () => {
    expect(BUDGETS['components/*']).toBe(6 * 1024);
    expect(BUDGETS['a11y-core']).toBe(12 * 1024);
  });
});
