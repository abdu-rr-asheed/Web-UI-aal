import { TestBed } from '@angular/core/testing';
import { DismissService, ScrollLockService, provideAal } from '@aal/a11y-core';
import { AalDialogState, type DialogCloseReason } from './dialog';

/**
 * `AalDialogState` — the modal dialog state machine (PRD §9.5, §7.12).
 *
 * **This file did not exist until 2026-12-24**, and its absence is why
 * `@aal/primitives` sat at 82.5% statement coverage against TR-05's 90% floor:
 * this one file was at **0%**, 52 uncovered statements, the single largest gap
 * in the layer.
 *
 * The behaviour was not untested — `libs/components/dialog/src/dialog.spec.ts`
 * exercises all of it through `AalDialog`. But that suite runs in the
 * *components* project, so the primitive's own package reported nothing, and
 * the most safety-critical state machine in the library had no test that
 * addressed it directly. Testing it through the component also means every
 * assertion is one layer away from the thing it is about, and a failure says
 * "the dialog component broke" when the truth may be narrower.
 *
 * Describe blocks are named after the documented failure modes, as in the
 * component suite, so the two read as one conformance story.
 */

/** A container with a focusable child, attached — the primitive requires both. */
function makeContainer(withFocusable = true): HTMLElement {
  const container = document.createElement('div');
  if (withFocusable) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Confirm';
    container.append(button);
  }
  document.body.append(container);
  return container;
}

function setup() {
  TestBed.configureTestingModule({
    providers: [provideAal({ assertions: 'off' }), AalDialogState],
  });
  return {
    state: TestBed.inject(AalDialogState),
    scroll: TestBed.inject(ScrollLockService),
    dismiss: TestBed.inject(DismissService),
  };
}

describe('AalDialogState', () => {
  describe('identity and description wiring', () => {
    it('generates three distinct ids', () => {
      const { state } = setup();
      const ids = [state.dialogId, state.titleId, state.descriptionId];
      expect(new Set(ids).size).toBe(3);
      expect(ids.every(Boolean)).toBe(true);
    });

    it('emits aria-describedby ONLY when a description exists', () => {
      // A dangling reference announces nothing while looking correct in the
      // markup, which is worse than having none at all.
      const { state } = setup();
      expect(state.describedBy()).toBeNull();

      state.setHasDescription(true);
      expect(state.describedBy()).toBe(state.descriptionId);

      state.setHasDescription(false);
      expect(state.describedBy()).toBeNull();
    });

    it('starts closed', () => {
      expect(setup().state.isOpen()).toBe(false);
    });
  });

  describe('FAILURE MODE 1 — focus is never moved into the dialog', () => {
    it('moves focus inside on open', () => {
      const { state } = setup();
      const container = makeContainer();

      state.open(container, () => undefined);

      expect(container.contains(document.activeElement)).toBe(true);
    });

    it('falls back to the container when nothing inside can take focus', () => {
      const { state } = setup();
      const container = makeContainer(false);

      state.open(container, () => undefined);

      expect(document.activeElement).toBe(container);
      expect(container.getAttribute('tabindex')).toBe('-1');
    });

    it('honours an explicit initialFocus over the first tabbable', () => {
      const { state } = setup();
      const container = makeContainer();
      const second = document.createElement('button');
      second.type = 'button';
      second.textContent = 'Cancel';
      container.append(second);

      state.open(container, () => undefined, { initialFocus: second });

      expect(document.activeElement).toBe(second);
    });
  });

  describe('FAILURE MODE 3 — focus is lost on close', () => {
    it('restores focus to whatever had it when the dialog opened', () => {
      const { state } = setup();
      const trigger = document.createElement('button');
      trigger.type = 'button';
      document.body.append(trigger);
      trigger.focus();

      state.open(makeContainer(), () => undefined);
      expect(document.activeElement).not.toBe(trigger);

      state.close('cancel');
      expect(document.activeElement).toBe(trigger);
    });

    it('restores to an explicit restoreTo when one is given', () => {
      const { state } = setup();
      const elsewhere = document.createElement('button');
      elsewhere.type = 'button';
      document.body.append(elsewhere);

      state.open(makeContainer(), () => undefined, { restoreTo: elsewhere });
      state.close('confirm');

      expect(document.activeElement).toBe(elsewhere);
    });
  });

  describe('the close callback', () => {
    it('reports a reason', () => {
      const { state } = setup();
      const reasons: DialogCloseReason[] = [];

      state.open(makeContainer(), (reason) => reasons.push(reason));
      state.close('confirm');

      expect(reasons).toHaveLength(1);
    });

    it('fires exactly once, however many times close is called', () => {
      const { state } = setup();
      const reasons: DialogCloseReason[] = [];

      state.open(makeContainer(), (reason) => reasons.push(reason));
      state.close('cancel');
      state.close('cancel');
      state.close('programmatic');

      expect(reasons).toHaveLength(1);
    });

    it('does nothing when close is called on a dialog that never opened', () => {
      const { state, scroll } = setup();
      state.close('cancel');
      expect(state.isOpen()).toBe(false);
      expect(scroll.locked).toBe(false);
    });

    it('ignores a second open while already open', () => {
      const { state } = setup();
      const first = makeContainer();
      const second = makeContainer();

      state.open(first, () => undefined);
      state.open(second, () => undefined);

      expect(state.isOpen()).toBe(true);
      expect(first.contains(document.activeElement)).toBe(true);
    });
  });

  describe('scroll containment', () => {
    it('locks the page while open and releases it on close', () => {
      const { state, scroll } = setup();

      state.open(makeContainer(), () => undefined);
      expect(scroll.locked).toBe(true);

      state.close('cancel');
      expect(scroll.locked).toBe(false);
    });
  });

  describe('FAILURE MODE 4 — nested dialogs collapse', () => {
    it('registers a dismiss layer while open and removes it on close', () => {
      const { state, dismiss } = setup();
      const before = dismiss.depth;

      state.open(makeContainer(), () => undefined);
      expect(dismiss.depth).toBe(before + 1);

      state.close('cancel');
      expect(dismiss.depth).toBe(before);
    });

    it('reports whether it is the top-most layer', () => {
      const { state } = setup();
      expect(state.isTopLayer()).toBe(false);

      state.open(makeContainer(), () => undefined);
      expect(state.isTopLayer()).toBe(true);
    });
  });

  describe('FAILURE MODE 6 — destroyed while open', () => {
    /*
     * Added 2026-12-23 after a dialog destroyed while open was found leaving
     * <body> scroll-locked, the background inert, and a stale layer on the
     * shared dismiss stack with document listeners attached. Destroying the
     * TestBed destroys the injector, which is what fires DestroyRef.
     */
    it('releases the scroll lock when the injector is destroyed', () => {
      const { state, scroll } = setup();
      state.open(makeContainer(), () => undefined);
      expect(scroll.locked).toBe(true);

      TestBed.resetTestingModule();

      expect(scroll.locked).toBe(false);
    });

    it('removes its dismiss layer, listeners and all', () => {
      const { state, dismiss } = setup();
      state.open(makeContainer(), () => undefined);
      const whileOpen = dismiss.depth;

      TestBed.resetTestingModule();

      expect(dismiss.depth).toBeLessThan(whileOpen);
    });

    it('does NOT invoke the close callback — destruction is not a close', () => {
      // The callback sets a model and emits an output on a component already
      // being destroyed, which is what produced the NG0953 "Unexpected emit
      // for destroyed OutputRef" flood.
      const { state } = setup();
      const reasons: DialogCloseReason[] = [];
      state.open(makeContainer(), (reason) => reasons.push(reason));

      TestBed.resetTestingModule();

      expect(reasons).toEqual([]);
    });

    it('is inert when destroyed having never opened', () => {
      const { scroll } = setup();
      expect(() => TestBed.resetTestingModule()).not.toThrow();
      expect(scroll.locked).toBe(false);
    });
  });
});
