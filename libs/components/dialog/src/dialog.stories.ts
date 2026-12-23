import { Component, signal } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { AalDialog } from './dialog';

/**
 * Every story needs a trigger, because a dialog that is simply rendered open
 * cannot demonstrate the thing that matters: focus moving in, the background
 * going inert, and focus coming back to where the user left it.
 */
@Component({
  selector: 'aal-dialog-demo',
  standalone: true,
  imports: [AalDialog],
  template: `
    <p>
      Background content. While the dialog is open this paragraph and the button below it are
      <code>inert</code> — not merely untabbable, but unreachable in browse mode too.
    </p>
    <button type="button" (click)="dialog.set(true)">{{ triggerLabel }}</button>

    <aal-dialog
      [heading]="heading"
      [description]="description"
      [variant]="variant"
      [dismissible]="dismissible"
      [(open)]="dialog"
    >
      <p>{{ body }}</p>
      <div aalDialogActions>
        <button type="button" (click)="dialog.set(false)">Cancel</button>
        <button type="button" [attr.data-aal-destructive]="destructive ? '' : null">
          {{ confirmLabel }}
        </button>
      </div>
    </aal-dialog>
  `,
})
class DialogDemo {
  heading = 'Confirm deletion';
  description = 'Deleting this record removes it permanently.';
  variant: 'dialog' | 'alertdialog' = 'dialog';
  dismissible = true;
  destructive = false;
  body = 'This cannot be undone.';
  triggerLabel = 'Open dialog';
  confirmLabel = 'Delete';
  readonly dialog = signal(false);
}

const meta: Meta<DialogDemo> = {
  title: 'Components/Dialog',
  component: DialogDemo,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: [
          'The complex widget that most reliably fails accessibility review in',
          'mainstream libraries. The failures are consistent enough to enumerate, and',
          'each has a test named after it:',
          '',
          '1. **Focus never moves into the dialog**, so a screen-reader user has no idea it opened.',
          '2. **Background stays readable in browse mode.** A focus trap stops `Tab`; it does nothing for the virtual cursor. `aria-modal` promises this and does not deliver it.',
          '3. **Focus is lost on close** — dumped on `<body>`.',
          '4. **Nested dialogs collapse** — one `Escape` closes both.',
          '5. **Focus lands on the destructive action**, so `Enter` deletes something.',
          '6. **A dialog destroyed while open gives nothing back** — a route change leaves the page scroll-locked and inert, with no explanation.',
          '',
          '### Accessibility',
          '',
          '| Aspect | Behaviour |',
          '| --- | --- |',
          '| Keyboard | `Tab` / `Shift+Tab` cycle inside only; `Escape` closes the top-most layer. The APG defines exactly these three keys. |',
          '| Modality | `aria-modal`, **plus** `inert` on background siblings, **plus** a visible scrim — all three, always |',
          '| Focus in | `[aalFocusInitial]` → first focusable → the container |',
          '| Focus out | The invoking element; if it is gone, `<main>` → `<h1>` → `<body>`, never silently lost |',
          '| Scrim click | **Does not dismiss.** Accidental dismissal loses work, and users with motor impairments mis-click far more often than the pattern\u2019s popularity suggests. |',
          '',
          '**`inert` is what carries the guarantee**, not `aria-modal` — the APG itself',
          'warns that screen-reader support for `aria-modal` varies. If `inert` is ever',
          'not applied, the dialog is a lie.',
          '',
          '**There is no entry animation to disable.** A dialog that fades in delays the',
          'moment focus becomes visible, and a scaling overlay is actively unpleasant',
          'for a user with a vestibular condition (AR-20).',
          '',
          '**WCAG 2.2 SC covered:** 1.3.1, 2.1.1, 2.1.2, 2.4.3, 2.4.7, 2.4.11, 4.1.2, 4.1.3.',
        ].join('\n'),
      },
    },
  },
};

export default meta;
type Story = StoryObj<DialogDemo>;

export const Default: Story = {};

export const AlertDialog: Story = {
  args: {
    variant: 'alertdialog',
    heading: 'Your session is about to expire',
    description: 'You will be signed out in two minutes.',
    body: 'Save your work now.',
    confirmLabel: 'Stay signed in',
  },
  parameters: {
    docs: {
      description: {
        story:
          '`alertdialog` is for an urgent interruption the user must answer. Screen readers treat it more assertively. Using it for an ordinary form dialog is the accessibility equivalent of crying wolf — the extra urgency stops meaning anything.',
      },
    },
  },
};

export const NotDismissible: Story = {
  args: { dismissible: false, confirmLabel: 'I understand' },
  parameters: {
    docs: {
      description: {
        story:
          'No close button. `Escape` still works — SC 2.1.2 is not optional, and a modal dialog is a deliberate focus trap that stays conformant only because there is always a way out.',
      },
    },
  },
};

export const DestructiveActionFirst: Story = {
  args: { destructive: true },
  parameters: {
    docs: {
      description: {
        story:
          'The confirm button is marked `data-aal-destructive`. If it ends up first in the tab order, AAL **reports it in dev mode** rather than silently focusing it — a screen-reader user pressing `Enter` to acknowledge the dialog would otherwise destroy something. It is not auto-corrected: the fix is button order, Cancel before Delete, which is the platform convention on every OS.',
      },
    },
  },
};
