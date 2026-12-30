/* eKLUB: motion. Marks the current section in the menu, slides content in on scroll and counts
   the numbers up.

   Loaded last, at the end of <body>. The steps are numbered as in the README, section
   "Jak program funguje". The looks of every animation are in motion.css; this script only
   decides when they start, by adding classes and attributes.

   A short script in <head> adds the class ek-motion to <html> unless the visitor asked for
   reduced motion. Without that class only step 1 runs and the content stays still. */
(function () {
  var root = document.documentElement;

  // What slides in on scroll, and how: '' from below, 'pop' grows, 'left' from the left,
  // 'bubble' one after another like chat messages. An element matched twice keeps the first.
  var REVEALS = [
    ['.w-hero__copy > *', ''],
    ['.w-hero__art .ek-ill', 'pop'],
    ['.w-hero__art .ek-sticker', 'pop'],
    ['.w-stats .ek-stat', ''],
    ['.ek-head > *', ''],
    ['.w-cards > *', 'pop'],
    ['.w-split > div:first-child > *', ''],
    ['.w-courses > *', 'pop'],
    ['.ek-dialogue > *', 'bubble'],
    ['.ek-reasons li', 'left'],
    ['.w-biz > div:first-child > *', ''],
    ['.ek-clients span', 'pop'],
    ['.w-duo > *', 'pop'],
    ['.w-contact > div:first-child > *', ''],
    ['.w-info > *', 'left'],
    ['.w-form', 'pop'],
    ['.ek-chainband > *', 'pop'],
    ['.ek-footer__grid > *', '']
  ];

  // Elements side by side start one after another; motion.css turns the order (--i) into a
  // delay. From this position on they start together, so the end of a long list is not late.
  var LAST_STAGGER = 7;
  // The "1. hodina zdarma" sticker lands after everything else in the hero.
  var STICKER_STAGGER = 8;

  // A section counts as the current one once its top passes this part of the window height.
  var READING_LINE = 0.35;
  // Scrolled further than this (px), the header gets its shadow.
  var HEADER_SHADOW_AFTER = 8;

  // Counters, times in milliseconds. "0 Kč" counts down from a price, everything else up from 0.
  // Where the price 590 comes from is not recorded; visitors see it for a moment.
  var PRICE_COUNTS_FROM = 590;
  var PRICE_DURATION = 1600;
  var NUMBER_DURATION = 1200;
  var COUNTER_DELAY = 150;

  function startMotion() {
    // 1. Menu follows the section being read
    followSectionsInMenu();

    // 2. Reduced motion, or an old browser: stop here
    if (!root.classList.contains('ek-motion')) return;
    // Tells the script in <head> that we arrived. Otherwise it gives up after 3 seconds and
    // shows the content without motion.
    window.EklubMotion = true;

    // 3. Hide what will slide in
    hideContentToReveal();

    // 4. Show each piece once it scrolls into view
    revealOnScroll();
  }

  // ---------- 1. Menu follows the section being read ----------

  function followSectionsInMenu() {
    var header = document.querySelector('[data-ek-header]');
    var links = Array.prototype.slice.call(document.querySelectorAll('.ek-nav a[href^="#"]'));
    var sections = links.map(function (link) { return document.querySelector(link.getAttribute('href')); });

    function update() {
      var current = currentSection(sections, window.innerHeight * READING_LINE);
      links.forEach(function (link, i) {
        if (i === current) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
      if (header) header.classList.toggle('is-scrolled', window.scrollY > HEADER_SHADOW_AFTER);
    }

    // passive: we never block the scroll, so the browser does not have to wait for us
    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  // Position of the last section whose top is above the line. Above the first section it stays
  // 0, so "Kurzy" is marked at the top of the page as in the design. Of two sections side by
  // side the later one wins: on wide screens "Překlady" is marked and "Tábor" never is.
  function currentSection(sections, line) {
    var current = 0;
    sections.forEach(function (section, i) {
      if (section && section.getBoundingClientRect().top <= line) current = i;
    });
    return current;
  }

  // ---------- 3. Hide what will slide in ----------

  function hideContentToReveal() {
    // ek-motion-init turns transitions off, otherwise the content would visibly fade out first.
    root.classList.add('ek-motion-init');

    var markedInParent = new Map(); // parent element -> how many of its children are marked
    REVEALS.forEach(function (reveal) {
      document.querySelectorAll(reveal[0]).forEach(function (el) {
        markForReveal(el, reveal[1], markedInParent);
      });
    });
    var sticker = document.querySelector('.w-hero__art .ek-sticker');
    if (sticker) sticker.style.setProperty('--i', STICKER_STAGGER);

    // Reading a size makes the browser apply the hidden state now, while transitions are off.
    void root.offsetHeight;
    root.classList.remove('ek-motion-init');
  }

  // Marks one element for motion.css, which hides it until it gets the class is-in.
  function markForReveal(el, kind, markedInParent) {
    if (el.hasAttribute('data-reveal')) return;
    var order = markedInParent.get(el.parentNode) || 0;
    markedInParent.set(el.parentNode, order + 1);
    el.setAttribute('data-reveal', kind);
    el.style.setProperty('--i', Math.min(order, LAST_STAGGER));
  }

  // ---------- 4. Show each piece once it scrolls into view ----------

  function revealOnScroll() {
    // An element counts as visible when 12 % of it is in the window, not counting the bottom
    // 8 %, so that the motion does not start at the very edge.
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        reveal(entry.target);
        observer.unobserve(entry.target); // each piece slides in once
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });

    // Wait two frames so that the hidden state is really on the screen first. Without it the
    // hero, visible from the start, would appear with no motion.
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        // .ek-wave and .ek-mark are underlined and highlighted words with their own animation.
        document.querySelectorAll('[data-reveal], .ek-wave, .ek-mark').forEach(function (el) {
          observer.observe(el);
        });
      });
    });
  }

  function reveal(el) {
    el.classList.add('is-in');
    var number = el.classList.contains('ek-stat') && el.querySelector('b');
    if (number) setTimeout(function () { runCounter(number); }, COUNTER_DELAY);
  }

  // Splits "13" or "0 Kč" into what to count and what to keep. Returns null for text that is
  // not one number, such as the range "2–4", which then stays as it is.
  function parseCounter(text) {
    var match = text.match(/^(\d+)(.*)$/);
    if (!match || /\d/.test(match[2])) return null;
    var to = +match[1];
    return {
      from: to === 0 ? PRICE_COUNTS_FROM : 0,
      to: to,
      suffix: match[2],
      duration: to === 0 ? PRICE_DURATION : NUMBER_DURATION
    };
  }

  // Number to show at a given part (0 to 1) of the animation. It slows down towards the end.
  function counterValue(counter, progress) {
    var eased = 1 - Math.pow(1 - progress, 3);
    return Math.round(counter.from + (counter.to - counter.from) * eased);
  }

  function runCounter(el) {
    var finalText = el.textContent.trim();
    var counter = parseCounter(finalText);
    if (!counter) return;

    var startTime = null; // set by the first frame
    function step(time) {
      if (startTime === null) startTime = time;
      var progress = Math.min((time - startTime) / counter.duration, 1);
      el.textContent = counterValue(counter, progress) + counter.suffix;
      if (progress < 1) requestAnimationFrame(step);
      else finish();
    }
    function finish() {
      el.textContent = finalText; // exactly what the HTML says, whatever the rounding did
      var note = el.parentNode.querySelector('.ek-hand'); // the handwritten "fakt!" by the price
      if (note) note.classList.add('is-in');
    }

    el.textContent = counter.from + counter.suffix;
    requestAnimationFrame(step);
  }

  // Browsers have no "module", so there the page starts. In Node the unit tests load this file and
  // get the functions one by one instead.
  if (typeof module === 'object') {
    module.exports = {
      currentSection: currentSection,
      markForReveal: markForReveal,
      parseCounter: parseCounter,
      counterValue: counterValue,
      reveal: reveal
    };
  } else {
    startMotion();
  }
})();
