// tabControls against a played layer: its own controls and the ones the page gives through a slot, in the order Tab
// reaches them. The keys themselves run in a browser, in apps/demo/e2e/footerLinkFocus.e2e.ts.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tabControls } from './useFocusTrap.ts';

// An element of a played page, a control or not, with the elements inside it and the boxes it draws.
function element(localName: string, control: boolean, inside: object[] = [], boxes = 1) {
  return {
    localName, matches: () => control, querySelectorAll: () => inside, getClientRects: () => ({ length: boxes }),
  };
}

// A layer whose query finds the elements listed.
function layer(...found: object[]) {
  return { querySelectorAll: () => found } as unknown as HTMLElement;
}

test('the controls the page gives through a slot stand at the slot\'s place', () => {
  const [field, credit, privacy, terms, words] = [
    element('textarea', true), element('a', true), element('a', true), element('a', true), element('b', false),
  ];
  const slot = { localName: 'slot', assignedElements: () => [element('p', false, [privacy]), words, terms] };
  assert.deepEqual(tabControls(layer(field, slot, credit)), [field, privacy, terms, credit]);
});

test('a slot that holds words and a hidden link adds no control', () => {
  const field = element('textarea', true);
  const slot = { localName: 'slot', assignedElements: () => [element('p', false, [element('a', true, [], 0)])] };
  assert.deepEqual(tabControls(layer(field, slot)), [field]);
});
