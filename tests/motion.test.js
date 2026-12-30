/* Tests of assets/js/motion.js: current section, order of the reveals, counters.
   Run: node --test
   Time is faked: requestAnimationFrame keeps the next frame and the test runs it with the time
   it wants. setTimeout runs at once. */
const { test, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { fakeElement } = require('./fake-page.js');

global.document = { documentElement: fakeElement() }; // read when the file loads
const motion = require('../assets/js/motion.js');

const realSetTimeout = global.setTimeout;
let nextFrame;
beforeEach(() => {
  nextFrame = null;
  global.requestAnimationFrame = (step) => { nextFrame = step; };
  global.setTimeout = (run) => run();
});
afterEach(() => { global.setTimeout = realSetTimeout; });

function runFrame(time) {
  const step = nextFrame;
  nextFrame = null;
  step(time);
}

// ---------- 1. Menu follows the section being read ----------

// A section whose top is this many pixels below the top of the window.
const sectionAt = (top) => ({ getBoundingClientRect: () => ({ top }) });

test('above the first section the first link stays marked', () => {
  assert.equal(motion.currentSection([sectionAt(900), sectionAt(1800)], 300), 0);
});

test('the last section above the line is the current one', () => {
  assert.equal(motion.currentSection([sectionAt(-900), sectionAt(100), sectionAt(1000)], 300), 1);
});

test('a section exactly on the line is current, one pixel below it is not', () => {
  assert.equal(motion.currentSection([sectionAt(-900), sectionAt(300)], 300), 1);
  assert.equal(motion.currentSection([sectionAt(-900), sectionAt(301)], 300), 0);
});

test('a link to a section that does not exist is skipped', () => {
  assert.equal(motion.currentSection([sectionAt(-900), null], 300), 0);
});

// ---------- 3. Hide what will slide in ----------

// Marks this many children of one parent and returns them.
function markSiblings(count) {
  const parentNode = {};
  const markedInParent = new Map();
  return Array.from({ length: count }, () => {
    const el = fakeElement({ properties: { parentNode } });
    motion.markForReveal(el, 'pop', markedInParent);
    return el;
  });
}

test('siblings start one after another, from the eighth on together', () => {
  // Otherwise the last of ten client names would appear almost a second late.
  const order = markSiblings(10).map((el) => el.style['--i']);

  assert.deepEqual(order, [0, 1, 2, 3, 4, 5, 6, 7, 7, 7]);
});

test('each parent counts its own children', () => {
  const markedInParent = new Map();
  const first = fakeElement({ properties: { parentNode: {} } });
  const second = fakeElement({ properties: { parentNode: {} } });

  motion.markForReveal(first, '', markedInParent);
  motion.markForReveal(second, '', markedInParent);

  assert.equal(second.style['--i'], 0);
});

test('an element matched twice keeps its first kind of motion', () => {
  const [el] = markSiblings(1);

  motion.markForReveal(el, 'left', new Map([[el.parentNode, 5]]));

  assert.equal(el.getAttribute('data-reveal'), 'pop');
  assert.equal(el.style['--i'], 0);
});

// ---------- 4. Counters ----------

test('an ordinary number counts up from zero', () => {
  assert.deepEqual(motion.parseCounter('20'), { from: 0, to: 20, suffix: '', duration: 1200 });
});

test('zero counts down from a price and keeps the currency', () => {
  assert.deepEqual(motion.parseCounter('0 Kč'), { from: 590, to: 0, suffix: ' Kč', duration: 1600 });
});

test('a range or a text is not counted', () => {
  // "2–4" would otherwise run through nonsense such as "1–4".
  assert.equal(motion.parseCounter('2–4'), null);
  assert.equal(motion.parseCounter('fakt!'), null);
  assert.equal(motion.parseCounter(''), null);
});

test('the value starts and ends exactly and slows down in between', () => {
  const up = { from: 0, to: 80 };

  assert.equal(motion.counterValue(up, 0), 0);
  assert.equal(motion.counterValue(up, 0.5), 70); // 7/8 of the way in half the time
  assert.equal(motion.counterValue(up, 1), 80);
  assert.equal(motion.counterValue({ from: 590, to: 0 }, 1), 0);
});

// A box from the numbers row: <div class="ek-stat"><b>text</b><span class="ek-hand">…
function makeStat(text) {
  const note = fakeElement();
  const number = fakeElement({ properties: { textContent: text } });
  const stat = fakeElement({ classes: ['ek-stat'], found: { b: number, '.ek-hand': note } });
  number.parentNode = stat;
  return { stat, number, note };
}

test('a revealed price runs down and the note comes only at the end', () => {
  const { stat, number, note } = makeStat('0 Kč');

  motion.reveal(stat);
  assert.equal(stat.classList.contains('is-in'), true);
  assert.equal(number.textContent, '590 Kč');

  runFrame(5000); // the first frame only sets the start, whatever the clock says
  assert.equal(number.textContent, '590 Kč');
  runFrame(5800);
  assert.equal(number.textContent, '74 Kč');
  assert.equal(note.classList.contains('is-in'), false);

  runFrame(9999); // a late frame must not overshoot
  assert.equal(number.textContent, '0 Kč');
  assert.equal(note.classList.contains('is-in'), true);
  assert.equal(nextFrame, null); // and the animation stops
});

test('a revealed range stays as written', () => {
  const { stat, number } = makeStat('2–4');

  motion.reveal(stat);

  assert.equal(number.textContent, '2–4');
  assert.equal(nextFrame, null);
});

test('bold text outside the numbers row is not counted', () => {
  const bold = fakeElement({ properties: { textContent: '24' } });
  const card = fakeElement({ found: { b: bold } });

  motion.reveal(card);

  assert.equal(card.classList.contains('is-in'), true);
  assert.equal(bold.textContent, '24');
  assert.equal(nextFrame, null);
});
