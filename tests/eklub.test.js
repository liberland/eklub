/* Tests of assets/js/eklub.js: icons, logo and the outline filter.
   Run: node --test
   The document is faked and says it is still loading, as it does when the script runs in <head>. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { fakeElement } = require('./fake-page.js');

global.window = {};
global.document = fakeElement({ properties: { readyState: 'loading', getElementById: () => null, body: null } });
require('../assets/js/eklub.js');
const { icon, icons, hydrate } = window.Eklub;

test('an icon has the asked size, or 24 without one', () => {
  assert.match(icon('phone', 20), /^<svg [^>]*width="20" height="20"/);
  assert.match(icon('phone'), /^<svg [^>]*width="24" height="24"/);
});

test('an unknown icon gives nothing instead of an error', () => {
  assert.equal(icon('neznama'), '');
});

test('every icon used on the page exists', () => {
  // A typo in index.html shows no error, only an empty gap, so it is easy to miss.
  const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
  const used = [...html.matchAll(/data-ek-icon="([^"]+)"/g)].map((match) => match[1]);

  assert.ok(used.length > 0);
  assert.deepEqual(used.filter((name) => !icons.includes(name)), []);
});

test('hydrate draws icons in their size and names the logo', () => {
  const small = fakeElement({ attributes: { 'data-ek-icon': 'mail', 'data-size': '40' } });
  const plain = fakeElement({ attributes: { 'data-ek-icon': 'mail' } });
  const svg = fakeElement({ attributes: { width: '440', height: '120' } });
  const logo = fakeElement({ found: { svg } });

  hydrate(fakeElement({ found: { '[data-ek-icon]': [small, plain], '[data-ek-logo]': [logo] } }));

  assert.match(small.innerHTML, /^<svg [^>]*width="40"/);
  assert.match(plain.innerHTML, /^<svg [^>]*width="24"/);
  assert.match(logo.innerHTML, /^<svg/);
  assert.equal(svg.hasAttribute('width'), false); // the fixed size would ignore the header height
  assert.equal(svg.getAttribute('aria-label'), 'eKLUB');
});

test('the outline filter is added once, however often hydrate runs', () => {
  // main.js calls hydrate and the script calls it again when the document is ready.
  let added = 0;
  document.body = { insertAdjacentHTML: () => { added += 1; } };
  document.getElementById = () => (added ? {} : null);

  hydrate();
  hydrate();

  assert.equal(added, 1);
});
