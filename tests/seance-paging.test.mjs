import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {mountSeancePaging, pagedChoice, PAGING_KEY} from '../site/js/seance-paging.js';

const page = () => {
  const dom = new JSDOM('<div id="r"><section class="sequence-seance"><p id="a"></p></section><section class="sequence-seance"><p id="b"></p></section></div>', {url: 'https://example.test/'});
  const doc = dom.window.document;
  return {root: doc.getElementById('r'), doc, env: {localStorage: dom.window.localStorage, matchMedia: () => ({matches: true})}};
};

test('a phone shows one séance; an outline target brings its own; the choice is remembered', () => {
  const {root, doc, env} = page(), [first, second] = root.querySelectorAll('section');
  const paging = mountSeancePaging(root, {env});
  assert.deepEqual([first.hidden, second.hidden], [false, true]);
  paging.reveal(doc.getElementById('b'));
  assert.deepEqual([first.hidden, second.hidden], [true, false]);
  root.querySelector('.seance-toggle').click();
  assert.deepEqual([first.hidden, second.hidden], [false, false]);
  assert.equal(pagedChoice(env), false);
  assert.equal(JSON.parse(env.localStorage.getItem(PAGING_KEY)).paged, false);
});
