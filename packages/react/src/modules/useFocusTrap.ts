// Keeps the Tab key inside a layer while it is open, such as the full page mode, the lightbox of a question's
// images or the connect window: Tab on the last control goes to the first, and Shift and Tab on the first goes
// to the last. A layer that took the focus itself on open, as the connect window's card does, sends Shift and
// Tab to its last control too, where the browser would leave the layer.
// Browsers disagree on which controls Tab reaches: Safari skips links unless the visitor's settings say otherwise. So
// the browser moves the focus itself, and an empty stop at the layer's end sends it round once Tab gets there.

import { useEffect } from 'react';
import type { RefObject } from 'react';

// The controls that may take the focus, which useFocusReturn.ts also reads.
export const FOCUSABLE = ['a[href]', 'button:not([disabled])', 'textarea', 'select', 'summary', 'input', '[tabindex]']
  .map((control) => `${control}:not([tabindex="-1"])`).join(', ');

// The element with focus, read from the node's own root so it works inside a shadow root too.
export function activeElement(node: Node): Element | null {
  return (node.getRootNode() as Document | ShadowRoot).activeElement;
}

// The layer's controls in page order. What the page gives a Web Component, its footer line or a card of tool results,
// shows through a slot and stays outside the layer, so a query of the layer finds the slot alone, and the slot gives
// the elements.
export function tabControls(layer: HTMLElement): HTMLElement[] {
  return [...layer.querySelectorAll<HTMLElement>(`${FOCUSABLE}, slot`)].flatMap((element) => {
    if (element.localName !== 'slot') {
      return [element];
    }
    return (element as HTMLSlotElement).assignedElements({ flatten: true })
      .flatMap((given) => [given as HTMLElement, ...given.querySelectorAll<HTMLElement>(FOCUSABLE)])
      .filter((each) => each.matches(FOCUSABLE));
  });
}

// Focuses the first of the controls that takes the focus. A disabled or a hidden one refuses it.
function focusFirst(controls: HTMLElement[]) {
  for (const control of controls) {
    control.focus();
    if (control.matches(':focus')) {
      return;
    }
  }
}

export function useFocusTrap(layerRef: RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const layer = layerRef.current;
    if (!enabled || !layer) {
      return undefined;
    }
    const stop = document.createElement('span');
    stop.tabIndex = 0;
    stop.style.position = 'fixed';
    let backwards = false;
    const goRound = () => {
      const controls = tabControls(layer).filter((control) => control !== stop);
      focusFirst(backwards ? controls.reverse() : controls);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') {
        return;
      }
      backwards = event.shiftKey;
      if (backwards && event.target === layer) {
        event.preventDefault();
        goRound();
      } else if (backwards) {
        layer.prepend(stop);
      } else {
        layer.append(stop);
      }
    };
    // The stop leaves the layer once the focus next moves inside it.
    const onFocus = (event: FocusEvent) => {
      if (event.target === stop) {
        goRound();
      }
      stop.remove();
    };
    // On the way down to the control, so a control that stops the key's event still gets the stop.
    layer.addEventListener('keydown', onKey, true);
    layer.addEventListener('focusin', onFocus);
    return () => {
      layer.removeEventListener('keydown', onKey, true);
      layer.removeEventListener('focusin', onFocus);
      stop.remove();
    };
  }, [layerRef, enabled]);
}
