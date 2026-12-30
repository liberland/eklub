/* Small stand-ins for the parts of the browser that the scripts touch.
   They hold only what the tests need: classes, attributes, listeners and lookups that the test
   fills in by hand. Layout and real selectors are not imitated. */

// An element. "found" maps a selector to the element, or list of elements, it should return.
function fakeElement(options) {
  options = options || {};
  const found = options.found || {};
  const classes = new Set(options.classes || []);
  const attributes = Object.assign({}, options.attributes);
  const listeners = {};
  return Object.assign({
    textContent: '',
    innerHTML: '',
    style: { setProperty(name, value) { this[name] = value; } },
    classList: {
      add: (name) => classes.add(name),
      contains: (name) => classes.has(name),
      toggle: (name, on) => (on ? classes.add(name) : classes.delete(name))
    },
    hasAttribute: (name) => name in attributes,
    getAttribute: (name) => (name in attributes ? attributes[name] : null),
    setAttribute: (name, value) => { attributes[name] = value; },
    removeAttribute: (name) => { delete attributes[name]; },
    querySelector: (selector) => [].concat(found[selector] || [])[0] || null,
    querySelectorAll: (selector) => [].concat(found[selector] || []),
    addEventListener: (type, listener) => { listeners[type] = listener; },
    // Runs the listener as the browser would, and reports whether the default was prevented.
    fire(type, event) {
      let prevented = false;
      listeners[type](Object.assign({ preventDefault: () => { prevented = true; } }, event));
      return prevented;
    }
  }, options.properties);
}

module.exports = { fakeElement };
