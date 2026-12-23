# Migrating from Angular Material to AAL

**Requirement:** DR-05 · **Scope:** the eight MUST components (PRD §4.1)
**Last updated:** 2026-12-24

---

## Read this first

**Angular Material is a good library, and this guide is not a case against
it.** It is maintained by the Angular team, it is thoroughly tested, and its
components are more accessible than most of what ships on the web. If
Material works for you, the honest advice is to keep it.

AAL differs in one specific way, and that difference is the only reason to
migrate: **AAL makes a component's accessibility semantics part of its public
API contract and refuses to let a consumer override them.** Material gives you
the escape hatches — `aria-label` passthrough on anything, `[attr.role]`,
arbitrary `ng-content` — and trusts you to use them correctly. AAL does not
offer them, because the research claim behind it is that the accessible
outcome should be the only reachable one (PRD §1, RQ1).

That trade is real and it cuts both ways. The first thing most migrations hit
is that something Material let them do is simply not expressible here.

## What will break, and why it is deliberate

| Material lets you                                | AAL does not                                            | Why (PRD §7.11)                                                                                                                                                                                    |
| ------------------------------------------------ | ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aria-label` on any component                    | Set a name only where it cannot be derived from content | Rule 2. An `aria-label` silently overrides visible text, which breaks voice control — the user says what they see, speech recognition matches the accessible name, and nothing happens (SC 2.5.3). |
| `[attr.role]="..."` to retype a component        | Nothing. The role is fixed per component.               | Rule 3. Every rendered ARIA attribute has exactly one origin in the codebase. That single-origin property is the research claim; a passthrough would falsify it.                                   |
| Three booleans for three variants                | `variant: 'primary' \| 'secondary' \| 'danger'`         | Rule 1. Boolean traps make invalid states representable.                                                                                                                                           |
| `[label]="'Save'"` on content-bearing components | `<aal-button>Save</aal-button>`                         | Rule 4. A string input cannot carry an icon, a badge or a nested element.                                                                                                                          |
| Deep `::ng-deep` overrides of focus styling      | `--aal-focus-ring-*` are **sealed** tokens              | PRD §10.2. `outline: none` without a compliant replacement is a Stylelint error with no exceptions.                                                                                                |

**If your migration needs one of those, stop and ask what the component is
doing.** In most cases we have found, the need disappears once the right
component is used — and where it does not, that is a gap in AAL worth filing
rather than working around.

## Versioning, before you start

**Any change to a rendered ARIA attribute, role or keyboard binding in AAL is
a semver-major release** ([ADR-0010](../decisions/ADR-0010-aria-and-keyboard-changes-are-semver-major.md)).
Majors will arrive more often than you are used to. That frequency is the
signal, not version inflation: a major means re-run your accessibility tests
before upgrading. Pin accordingly, and read the changelog rather than the
version number.

---

## The eight components

### 1. Button — `mat-button` → `<aal-button>`

```html
<!-- Material -->
<button mat-raised-button color="primary" [disabled]="saving">Save</button>
<button mat-icon-button aria-label="Close"><mat-icon>close</mat-icon></button>

<!-- AAL -->
<aal-button variant="primary" [disabled]="saving">Save</aal-button>
<aal-button variant="secondary" ariaLabel="Close">
  <svg aria-hidden="true" focusable="false">…</svg>
</aal-button>
```

| Material                                    | AAL                                       | Note                                                                                                       |
| ------------------------------------------- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `color="primary"`                           | `variant="primary"`                       | `color` named an appearance; `variant` names a role. `danger` is a variant here, not a colour.             |
| `mat-raised-button` / `mat-flat-button` / … | `variant` + `size`                        | Appearance is not a separate component.                                                                    |
| `aria-label` (optional)                     | `ariaLabel` (**required when icon-only**) | Enforced: `A11yAssertService` fails in dev when nothing produces an accessible name.                       |
| —                                           | `loading` + `loadingLabel`                | Stays focusable and reports `aria-disabled`, rather than becoming unfocusable and losing the user's place. |
| `[attr.aria-pressed]` by hand               | `pressed`                                 | Toggle semantics are an input, not an attribute you set.                                                   |

**Watch for:** Material's icon buttons frequently ship with no label at all.
Those become compile-or-dev-time failures here, which is the point. Expect to
write a lot of labels during this migration, and treat the number you had to
write as a finding about the old code.

---

### 2. Text Field — `mat-form-field` → `<aal-text-field>`

```html
<!-- Material -->
<mat-form-field>
  <mat-label>Email address</mat-label>
  <input matInput type="email" [formControl]="email" placeholder="jane@example.com" />
  <mat-hint>We never share it.</mat-hint>
  <mat-error *ngIf="email.hasError('required')">Enter an email address</mat-error>
</mat-form-field>

<!-- AAL -->
<aal-text-field
  label="Email address"
  type="email"
  [formControl]="email"
  placeholder="jane@example.com"
  hint="We never share it."
  [error]="email.hasError('required') ? 'Enter an email address' : ''"
/>
```

| Material                                        | AAL                                                                                                     |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `<mat-label>` child                             | `label` input, **required by the type system**                                                          |
| `<mat-hint>` / `<mat-error>` children           | `hint` / `error` inputs                                                                                 |
| `floatLabel="never"` + placeholder as the label | Not available. Use `hideLabel` if the purpose is genuinely unmistakable.                                |
| `appearance="outline" \| "fill"`                | Not an input. One appearance, from tokens.                                                              |
| `autocomplete="..."` free string                | `autocomplete` is a **typed union** — a non-existent token is a compile error, not silent dead autofill |

**Watch for:** Material's floating label is a label, so that migration is
clean. What does not migrate is `floatLabel="never"` used to get a
placeholder-only field — AAL has no equivalent, because the placeholder
vanishes the moment the user types.

**Known gap:** AAL's error is referenced by `aria-describedby` but is **not**
a live region. An error appearing reactively on a field the user already left
is linked but not announced; call `focusWithError()` on submit. Material does
announce via its own live region. See `docs/patterns/text-field.md`,
divergence 2.

---

### 3. Checkbox / Radio — `mat-checkbox`, `mat-radio-group` → `<aal-checkbox>`, `<aal-radio-group>`

```html
<!-- Material -->
<mat-checkbox [(ngModel)]="subscribed">Subscribe</mat-checkbox>

<mat-radio-group [(ngModel)]="delivery" aria-label="Delivery method">
  <mat-radio-button value="standard">Standard</mat-radio-button>
  <mat-radio-button value="express">Express</mat-radio-button>
</mat-radio-group>

<!-- AAL -->
<aal-checkbox [(checked)]="subscribed">Subscribe</aal-checkbox>

<aal-radio-group legend="Delivery method" [options]="deliveryOptions" [(value)]="delivery" />
```

**The radio group is the biggest structural change in this guide.** Material
projects `<mat-radio-button>` children; AAL takes `options` as **data**.

A radio group is not a container of independent controls — it is one control
with several values, and its single tab stop, arrow-key selection and group
name are properties of the whole. Projecting children invites a group whose
members have mismatched `name` attributes, which silently becomes several
one-option groups that all appear selectable at once. This is a deliberate
exception to AAL's own content-projection rule.

| Material                      | AAL                                                                      |
| ----------------------------- | ------------------------------------------------------------------------ |
| `<mat-radio-button>` children | `options: AalRadioOption[]`                                              |
| `aria-label` on the group     | `legend` — a real `<fieldset>`/`<legend>`, which also announces "1 of 3" |
| `[indeterminate]` two-way     | `indeterminate` is **read-only** here                                    |

**Known gap:** AAL's tri-state checkbox can _display_ mixed but cannot _enter_
it from the keyboard — the APG's `Space` cycle is not implemented. Material
does not implement it either. See `docs/patterns/choice.md`, D-C3.

**Cross-browser note:** arrow keys wrap in Chromium and Firefox and **clamp in
WebKit**. That is native radio behaviour, not AAL's, and Material inherits it
too. Measured and recorded as D-009.

---

### 4. Select — `mat-select` → `<aal-native-select>` _(preferred)_ or `<aal-select>`

**Prefer `<aal-native-select>`.** It is a real `<select>`: it gets the mobile
picker, the platform keyboard model and screen-reader behaviour tuned over
decades. `<aal-select>` exists for multi-select and rich option content, and
is the more faithful migration target for `mat-select` — but if your
`mat-select` is a simple single-select, the native one is the better
destination.

```html
<!-- Material -->
<mat-form-field>
  <mat-label>Country</mat-label>
  <mat-select [(value)]="country">
    <mat-option value="uk">United Kingdom</mat-option>
  </mat-select>
</mat-form-field>

<!-- AAL — preferred -->
<aal-native-select label="Country" [options]="countries" [(value)]="country" />
```

| Material                 | AAL                                                                                                                              |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| `<mat-option>` children  | `options` as data                                                                                                                |
| `<mat-optgroup>`         | **Not implemented.** See below.                                                                                                  |
| `multiple`               | `multiple` on `<aal-select>`                                                                                                     |
| Overlay-positioned panel | Rendered inline, below the trigger ([ADR-0004](../decisions/ADR-0004-inline-dialog-rather-than-cdk-overlay-or-native-dialog.md)) |

**Known gaps, stated plainly:**

- **Option grouping is not implemented.** PRD §9.4 specifies it and it does
  not exist. If your `mat-select` uses `<mat-optgroup>`, AAL has nowhere for
  it to go yet.
- `aria-multiselectable` on a listbox owned by a `role="combobox"` trigger
  **has no APG basis**. Material does not do this either. See
  `docs/patterns/select.md`, D-7.
- Single-select `<aal-select>` has **no end-to-end test coverage** — the docs
  app ships only a multi-select.

---

### 5. Dialog — `MatDialog` → `<aal-dialog>`

```ts
// Material — imperative
const ref = this.dialog.open(ConfirmComponent, { data: { id }, disableClose: true });
ref.afterClosed().subscribe((result) => …);
```

```html
<!-- AAL — declarative -->
<aal-dialog
  #confirm
  heading="Delete record?"
  description="This cannot be undone."
  variant="alertdialog"
  [dismissible]="false"
  (closed)="onClosed($event)"
>
  <div aalDialogActions>
    <button type="button" (click)="confirm.open.set(false)">Cancel</button>
    <button type="button" data-aal-destructive (click)="remove()">Delete</button>
  </div>
</aal-dialog>
```

**This is the largest API change.** Material's dialog is a service that opens
a component; AAL's is a component bound to a signal. There is no `.open()`
returning a ref, no `afterClosed()` observable, and no `data` injection — the
dialog's content is written where it is used, with ordinary bindings.

| Material                         | AAL                                                                                                                                                                 |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dialog.open(Cmp, {data})`       | `<aal-dialog>` in the template; `open` is a `model`                                                                                                                 |
| `afterClosed()` observable       | `(closed)` output with a typed reason                                                                                                                               |
| `disableClose: true`             | `[dismissible]="false"`                                                                                                                                             |
| `role: 'alertdialog'`            | `variant="alertdialog"`                                                                                                                                             |
| Backdrop click closes by default | **Never closes on scrim click.** Accidental dismissal loses work, and users with motor impairments mis-click far more often than the pattern's popularity suggests. |

**What you gain:** `inert` on background content, not merely a focus trap. A
trap stops `Tab`; it does nothing for a screen-reader user in browse mode, who
reads straight into content they cannot reach. Plus a dismiss-layer stack, so
`Escape` closes only the top-most dialog, and a dev-mode failure if the first
tabbable element is marked `data-aal-destructive`.

**Order your buttons Cancel-then-Delete.** AAL reports it in dev if you do
not, rather than silently focusing the destructive action.

---

### 6. Navigation — `mat-nav-list` / `MatMenu` → `<aal-nav>`

```html
<!-- AAL -->
<aal-nav label="Main" [items]="navItems" />
```

AAL uses the **Disclosure Navigation Menu** pattern, not `role="menu"`
([ADR-0005](../decisions/ADR-0005-disclosure-navigation-not-role-menu.md)).
This is the most common semantic error in site navigation: `role="menu"` is
for application menus — the File/Edit kind — and announcing a list of links as
a menu tells a screen-reader user to expect arrow-key navigation and
`menuitem` semantics that a nav bar does not provide.

If you are migrating a `MatMenu` used as a genuine application menu, use
`@aal/components/menu` instead, which does implement `role="menu"` correctly.

---

### 7. Tabs — `mat-tab-group` → `<aal-tabs>`

```html
<!-- Material -->
<mat-tab-group [(selectedIndex)]="index">
  <mat-tab label="Details">…</mat-tab>
</mat-tab-group>

<!-- AAL -->
<aal-tabs label="Account settings" [(selectedIndex)]="index">
  <aal-tab label="Details">…</aal-tab>
</aal-tabs>
```

| Material                                      | AAL                                                                                                          |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| no group label                                | `label` — required; names the `tablist`                                                                      |
| automatic activation                          | `activation="manual"` **by default** ([ADR-0008](../decisions/ADR-0008-manual-tab-activation-by-default.md)) |
| `disabled` removes the tab from the tab order | `aria-disabled` — still discoverable                                                                         |

**Behaviour change to expect:** with manual activation, arrow keys move focus
without switching panels; `Enter` or `Space` activates. Automatic activation
is fine for cheap panels and actively hostile when a panel is expensive or
loads data — the user arrowing past three tabs triggers three loads they did
not ask for.

---

### 8. Table — `mat-table` → `<aal-table>`

```html
<!-- AAL -->
<aal-table
  caption="Orders"
  [columns]="columns"
  [rows]="rows"
  rowKey="id"
  [selectable]="true"
  (sortChange)="onSort($event)"
/>
```

| Material                                            | AAL                                                                                        |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `<ng-container matColumnDef>` templates             | `columns` as data                                                                          |
| `mat-sort-header` directive                         | a column's `sortable` flag                                                                 |
| no caption                                          | `caption` — **required**, and it is the table's accessible name                            |
| `cdk-table` renders `<div role="table">` by default | always a native `<table>` ([ADR-0006](../decisions/ADR-0006-native-table-not-css-grid.md)) |

**Mode:** AAL ships **static table mode** only. Grid mode — `role="grid"`,
cell-by-cell arrow navigation, one tab stop — is a separate increment and does
not exist. If your `mat-table` relies on cell navigation, AAL cannot replace
it yet.

---

## Migration order that works

1. **Button first.** Highest count, simplest change, and it surfaces every
   unlabelled icon button in the codebase early — which is the number you
   actually want to know before planning the rest.
2. **Text Field and Checkbox/Radio.** Forms are where accessibility defects
   concentrate, and where AAL's enforcement pays back fastest.
3. **Tabs and Navigation.** Self-contained.
4. **Select.** Read the known gaps above first — grouping may block you.
5. **Dialog last.** It is the largest API change and the one most likely to
   need rethinking rather than rewriting.

## Running both at once

They coexist. AAL's styles are scoped to `aal-*` selectors and its tokens are
`--aal-*` prefixed, so nothing collides with Material's theming. Migrate
component by component.

The one thing to watch: **two focus-ring systems**. AAL's ring is a sealed
invariant and Material's is themeable, so a migrated page will have two
visually different focus indicators until the migration finishes. Both are
conformant; it just looks inconsistent. That is cosmetic and temporary, and
not a reason to override AAL's ring — which you cannot do anyway.

## What AAL does not have

Stated here rather than discovered halfway through:

- Datepicker, slider, stepper, chips, autocomplete, snackbar, bottom sheet,
  tree, paginator-as-a-service, expansion panel with Material's API
- `mat-optgroup` equivalent (option grouping)
- Grid-mode table
- A theming system with runtime-switchable palettes — AAL has four fixed
  themes (light, dark, high-contrast, forced-colors), all contrast-validated
  at build time

If you need those, a partial migration is the right answer, not a full one.
