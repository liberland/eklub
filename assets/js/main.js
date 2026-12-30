/* eKLUB: page behaviour. Mobile menu, links that preselect a topic, contact form.

   Loaded at the end of <body>, so every element already exists. The steps are numbered as in
   the README, section "Jak program funguje". The page has no server: the form opens the
   visitor's own e-mail program with the message filled in. */
(function () {
  // Where the form sends messages, and the number offered when the e-mail program does not open.
  var SCHOOL_EMAIL = 'eklub@eklub.cz';
  var SCHOOL_PHONE = '+420 608 101 105';

  // Topic used if no option in the form is selected. Same as the one checked in the HTML.
  var DEFAULT_TOPIC = 'Kurz';

  function startPage() {
    // 1. Icons and logo. eklub.js also does this by itself, but only once the whole document is
    //    ready; calling it here draws them a moment earlier.
    if (window.Eklub) window.Eklub.hydrate();

    // 2. Mobile menu
    setUpMobileMenu(document.querySelector('[data-ek-header]'));

    // 3. and 4. Contact form and the links that lead to it
    var form = document.querySelector('[data-ek-form]');
    if (form) {
      setUpTopicLinks(form);
      setUpContactForm(form);
    }
  }

  // ---------- 2. Mobile menu ----------

  // On narrow screens the navigation is hidden and the "Menu" button opens it. This only
  // switches the class is-open; page.css does the showing.
  function setUpMobileMenu(header) {
    var burger = header && header.querySelector('.ek-burger');
    if (!burger) return;

    function setOpen(open) {
      header.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false'); // for screen readers
      burger.textContent = open ? 'Zavřít' : 'Menu';
    }

    burger.addEventListener('click', function () {
      setOpen(!header.classList.contains('is-open'));
    });
    // The links only scroll within this page, so without this the menu would stay open over
    // the section the visitor has just chosen.
    header.querySelectorAll('.ek-nav a').forEach(function (link) {
      link.addEventListener('click', function () { setOpen(false); });
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') setOpen(false);
    });
  }

  // ---------- 3. Links that preselect a topic ----------

  // Links such as "Jazykový audit zdarma" carry data-ek-topic="Pro firmu". Clicking one selects
  // that option in the form, and the link itself then scrolls down to it.
  function setUpTopicLinks(form) {
    document.querySelectorAll('[data-ek-topic]').forEach(function (link) {
      link.addEventListener('click', function () {
        var option = form.querySelector('input[name="t"][value="' + link.getAttribute('data-ek-topic') + '"]');
        if (option) option.checked = true;
      });
    });
  }

  // ---------- 4. Contact form ----------

  // The browser checks the required fields first; "submit" comes only when they are valid.
  function setUpContactForm(form) {
    form.addEventListener('submit', function (event) {
      // The form's own action="mailto:" is for visitors without JavaScript. Browsers send it
      // as raw "name=value" lines, so here we write a readable message instead.
      event.preventDefault();
      window.location.href = mailtoLink(readForm(form));
      showSentNote(form);
    });
  }

  // Collects what the visitor typed. A field missing from the HTML counts as empty.
  function readForm(form) {
    function value(name) {
      var field = form.elements[name];
      return field ? field.value.trim() : '';
    }
    var chosen = form.querySelector('input[name="t"]:checked');
    return {
      topic: (chosen && chosen.value) || DEFAULT_TOPIC,
      name: value('jmeno'),
      company: value('firma'),
      email: value('email'),
      phone: value('telefon'),
      message: value('zprava')
    };
  }

  // Text of the e-mail. Optional fields get a line only when filled in. The empty line sets the
  // visitor's own words apart from the contact details.
  function messageText(inquiry) {
    var lines = ['Zájem o: ' + inquiry.topic, 'Jméno: ' + inquiry.name];
    if (inquiry.company) lines.push('Firma: ' + inquiry.company);
    lines.push('E-mail: ' + inquiry.email);
    if (inquiry.phone) lines.push('Telefon: ' + inquiry.phone);
    lines.push('', inquiry.message);
    return lines.join('\n');
  }

  // Address that opens the e-mail program with recipient, subject and text filled in. Encoding
  // is needed because an "&" or a line break typed by the visitor would cut the message short.
  function mailtoLink(inquiry) {
    var subject = 'Poptávka z webu – ' + inquiry.topic + ' – ' + inquiry.name;
    return 'mailto:' + SCHOOL_EMAIL +
      '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(messageText(inquiry));
  }

  // Tells the visitor that the message still has to be sent from their e-mail program. The page
  // cannot find out whether that program opened, hence the phone number.
  function showSentNote(form) {
    var note = form.querySelector('.w-cta .ek-small');
    if (!note) return;
    note.textContent = 'Otevřeli jsme váš e-mail. Stačí zprávu odeslat – nebo volejte ' + SCHOOL_PHONE + '.';
    note.classList.add('w-form__done');
  }

  // Browsers have no "module", so there the page starts. In Node the unit tests load this file and
  // get the functions one by one instead.
  if (typeof module === 'object') {
    module.exports = {
      setUpMobileMenu: setUpMobileMenu,
      setUpTopicLinks: setUpTopicLinks,
      setUpContactForm: setUpContactForm,
      readForm: readForm,
      messageText: messageText,
      mailtoLink: mailtoLink,
      showSentNote: showSentNote
    };
  } else {
    startPage();
  }
})();
