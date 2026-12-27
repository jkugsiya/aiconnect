// Keeps the Tab key inside a layer while it is open, such as the full page mode, the lightbox of a question's
// images or the connect window: Tab on the last control goes to the first, and Shift and Tab on the first goes
// to the last. A layer that took the focus itself on open, as the connect window's card does, sends Shift and
// Tab to its last control too, where the browser would leave the layer.

import { useEffect } from 'react';
import type { RefObject } from 'react';

// The controls Tab reaches, which useFocusReturn.ts also reads.
export const FOCUSABLE = 'a[href]:not([tabindex="-1"]), button:not([disabled]):not([tabindex="-1"]), textarea, '
  + 'input:not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])';

// The element with focus, read from the node's own root so it works inside a shadow root too.
export function activeElement(node: Node): Element | null {
  return (node.getRootNode() as Document | ShadowRoot).activeElement;
}

// The layer's controls in the order Tab reaches them. What the page gives a Web Component, its footer line or a card of
// tool results, shows through a slot and stays outside the layer, so a query of the layer finds the slot alone, and the
// slot gives the elements. A link the page hides draws no box and takes no focus, so it is left out.
export function tabControls(layer: HTMLElement): HTMLElement[] {
  return [...layer.querySelectorAll<HTMLElement>(`${FOCUSABLE}, slot`)].flatMap((element) => {
    if (element.localName !== 'slot') {
      return [element];
    }
    return (element as HTMLSlotElement).assignedElements({ flatten: true })
      .flatMap((given) => [given as HTMLElement, ...given.querySelectorAll<HTMLElement>(FOCUSABLE)])
      .filter((each) => each.matches(FOCUSABLE) && each.getClientRects().length > 0);
  });
}

export function useFocusTrap(layerRef: RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const layer = layerRef.current;
    if (!enabled || !layer) {
      return undefined;
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') {
        return;
      }
      const focusable = tabControls(layer);
      if (focusable.length === 0) {
        return;
      }
      const edge = event.shiftKey ? focusable[0] : focusable[focusable.length - 1];
      // The key's target holds the focus, a slotted link included, which the shadow root's activeElement leaves out.
      if (event.target === edge || (event.shiftKey && event.target === layer)) {
        event.preventDefault();
        (event.shiftKey ? focusable[focusable.length - 1] : focusable[0]).focus();
      }
    };
    layer.addEventListener('keydown', onKey);
    return () => layer.removeEventListener('keydown', onKey);
  }, [layerRef, enabled]);
}
