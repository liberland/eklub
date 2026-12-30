/* Tests of assets/js/main.js: mobile menu, topic links, contact form.
   Run: node --test
   The page is faked (fake-page.js), so no browser is needed. Setting window.location only stores
   the address, which lets us read the mailto: link instead of opening an e-mail program. */
const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { fakeElement } = require('./fake-page.js');
const main = require('../assets/js/main.js');

beforeEach(() => {
  global.document = fakeElement();
  global.window = { location: { href: '' } };
});

// A complete inquiry; each test changes only what it is about.
function makeInquiry(changes) {
  return Object.assign({
    topic: 'Kurz', name: 'Jana Nováková', company: '', email: 'jana@email.cz', phone: '', message: 'Dobrý den'
  }, changes);
}

// The form with the given field values. topic null means that no option is selected.
function makeForm(values, topic) {
  const elements = {};
  for (const name in values) elements[name] = { value: values[name] };
  const found = { '.w-cta .ek-small': fakeElement() };
  if (topic) found['input[name="t"]:checked'] = { value: topic };
  return fakeElement({ found, properties: { elements } });
}

// ---------- 2. Mobile menu ----------

function makeMenu() {
  const burger = fakeElement();
  const link = fakeElement();
  const header = fakeElement({ found: { '.ek-burger': burger, '.ek-nav a': [link] } });
  main.setUpMobileMenu(header);
  return { header, burger, link };
}

test('the button opens the menu and says so to screen readers', () => {
  const { header, burger } = makeMenu();

  burger.fire('click');

  assert.equal(header.classList.contains('is-open'), true);
  assert.equal(burger.getAttribute('aria-expanded'), 'true');
  assert.equal(burger.textContent, 'Zavřít');
});

test('a second press closes the menu again', () => {
  const { header, burger } = makeMenu();

  burger.fire('click');
  burger.fire('click');

  assert.equal(header.classList.contains('is-open'), false);
  assert.equal(burger.getAttribute('aria-expanded'), 'false');
  assert.equal(burger.textContent, 'Menu');
});

test('choosing a section closes the menu', () => {
  // The link only scrolls the same page, so an open menu would cover the chosen section.
  const { header, burger, link } = makeMenu();
  burger.fire('click');

  link.fire('click');

  assert.equal(header.classList.contains('is-open'), false);
});

test('Escape closes the menu and other keys do not', () => {
  const { header, burger } = makeMenu();
  burger.fire('click');

  document.fire('keydown', { key: 'a' });
  assert.equal(header.classList.contains('is-open'), true);

  document.fire('keydown', { key: 'Escape' });
  assert.equal(header.classList.contains('is-open'), false);
});

test('a page without a header or without the button does not fail', () => {
  // An error here would stop the script before it sets up the form.
  assert.doesNotThrow(() => main.setUpMobileMenu(null));
  assert.doesNotThrow(() => main.setUpMobileMenu(fakeElement()));
});

// ---------- 3. Links that preselect a topic ----------

test('a link selects its topic in the form', () => {
  const link = fakeElement({ attributes: { 'data-ek-topic': 'Pro firmu' } });
  const option = { checked: false };
  document = fakeElement({ found: { '[data-ek-topic]': [link] } });
  main.setUpTopicLinks(fakeElement({ found: { 'input[name="t"][value="Pro firmu"]': option } }));

  link.fire('click');

  assert.equal(option.checked, true);
});

test('a link with a topic the form does not have is harmless', () => {
  // Happens when someone renames an option in the HTML and forgets the link.
  const link = fakeElement({ attributes: { 'data-ek-topic': 'Tábor' } });
  document = fakeElement({ found: { '[data-ek-topic]': [link] } });
  main.setUpTopicLinks(fakeElement());

  assert.doesNotThrow(() => link.fire('click'));
});

// ---------- 4. Contact form ----------

test('the form is read without spaces around the values', () => {
  // Phones often add a space after a suggested word.
  const form = makeForm({ jmeno: ' Jana ', firma: '', email: ' jana@email.cz ', telefon: ' 1 ', zprava: ' Ahoj ' }, 'Překlad');

  assert.deepEqual(main.readForm(form),
    { topic: 'Překlad', name: 'Jana', company: '', email: 'jana@email.cz', phone: '1', message: 'Ahoj' });
});

test('missing fields count as empty and the topic falls back to Kurz', () => {
  const form = makeForm({ jmeno: 'Jana' }, null);

  assert.deepEqual(main.readForm(form),
    { topic: 'Kurz', name: 'Jana', company: '', email: '', phone: '', message: '' });
});

test('the message has a line for every filled field', () => {
  const inquiry = makeInquiry({ topic: 'Pro firmu', company: 'ACME', phone: '608 000 000', message: 'První\nDruhý' });

  assert.equal(main.messageText(inquiry),
    'Zájem o: Pro firmu\nJméno: Jana Nováková\nFirma: ACME\nE-mail: jana@email.cz\nTelefon: 608 000 000\n\nPrvní\nDruhý');
});

test('empty optional fields leave no line behind', () => {
  // "Firma:" with nothing after it would look to the school like lost data.
  assert.equal(main.messageText(makeInquiry()),
    'Zájem o: Kurz\nJméno: Jana Nováková\nE-mail: jana@email.cz\n\nDobrý den');
});

test('the e-mail goes to the school with topic and name in the subject', () => {
  const link = main.mailtoLink(makeInquiry({ name: 'Eva' }));

  assert.ok(link.startsWith('mailto:eklub@eklub.cz?subject=Popt%C3%A1vka%20z%20webu%20%E2%80%93%20Kurz%20%E2%80%93%20Eva&body='), link);
});

test('special characters typed by the visitor do not cut the message short', () => {
  // An unencoded "&" would start another parameter and the rest of the text would be lost.
  const link = main.mailtoLink(makeInquiry({ name: 'A & B', message: '50 % = půl? #1' }));

  assert.equal(link.split('&').length, 2); // only the one between subject and body
  assert.ok(link.endsWith('50%20%25%20%3D%20p%C5%AFl%3F%20%231'), link);
});

test('submitting opens the e-mail and tells the visitor to send it', () => {
  const form = makeForm({ jmeno: 'Eva', email: 'e@e.cz' }, 'Kurz');
  main.setUpContactForm(form);

  const prevented = form.fire('submit');

  // Without preventDefault the browser would also send the form its own, unreadable way.
  assert.equal(prevented, true);
  assert.ok(window.location.href.startsWith('mailto:eklub@eklub.cz?'));
  const note = form.querySelector('.w-cta .ek-small');
  assert.match(note.textContent, /Stačí zprávu odeslat.*\+420 608 101 105/);
  assert.equal(note.classList.contains('w-form__done'), true);
});

test('a form without the note can still be sent', () => {
  assert.doesNotThrow(() => main.showSentNote(fakeElement()));
});
