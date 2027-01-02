import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../src/assets/scripts/site-events.js', import.meta.url), 'utf8');

// Runs the script against a stand-in page. `message` is Pagefind's status line.
function setup({blocked = false} = {}) {
  const sent = [], listeners = {}, page = {message: ''};
  let timers = [];
  vm.runInNewContext(source, {
    document: {addEventListener: (type, fn) => (listeners[type] = fn)},
    setTimeout: fn => timers.push(fn),
    clearTimeout: id => id && (timers[id - 1] = null),
    ...(blocked ? {} : {fathom: {trackEvent: (...args) => sent.push(args)}})
  });
  const element = attributes => ({getAttribute: name => attributes[name] ?? null});
  return {
    sent, page, listeners,
    names: () => sent.map(args => args[0]),
    click: attributes => listeners.click({target: {closest: () => attributes && element(attributes)}}),
    change: attributes => listeners.change({target: element(attributes)}),
    type: (value, isTrusted = true) => listeners.input({
      isTrusted,
      target: {value, matches: () => true, closest: () => ({querySelector: () => ({textContent: page.message})})}
    }),
    wait: () => { const due = timers; timers = []; due.forEach(fn => fn && fn()); }
  };
}

test('company links send the visit and the kind of link', () => {
  const s = setup();
  s.click({'data-track-outbound': 'Acme & Co', 'data-track-link': 'jobs'});
  s.click({'data-track-outbound': 'Beta', 'data-track-link': 'website'});
  s.click(null);
  assert.deepEqual(s.names(), ['Visit: Acme & Co', 'Click: jobs', 'Visit: Beta', 'Click: website']);
});

test('contribute links and filters send their name only', () => {
  const s = setup();
  s.click({'data-track-contribute': 'add'});
  s.click({'data-track-contribute': 'edit'});
  s.change({'data-track-filter': 'region'});
  s.change({});
  assert.deepEqual(s.sent, [['Contribute: add'], ['Contribute: edit'], ['Filter: region']]);
});

test('a search is counted once, after typing stops, without its text', () => {
  const s = setup();
  s.type('sec'); s.type('secret');
  assert.deepEqual(s.names(), []);
  s.page.message = 'Searching for secret...'; s.wait();
  s.page.message = 'No results for secret'; s.wait();
  s.type('secret two'); s.wait(); s.wait();
  assert.deepEqual(s.sent, [['Search: used'], ['Search: no results']]);
});

test('a search with results, cleared text and text filled in by the page', () => {
  const s = setup();
  s.type('filled in', false); s.wait();
  assert.deepEqual(s.names(), []);
  s.type('   '); s.wait();
  assert.deepEqual(s.names(), []);
  s.page.message = '19 results for gitlab';
  s.type('gitlab'); s.wait(); s.wait();
  assert.deepEqual(s.names(), ['Search: used']);
});

test('text cleared before the wait is over is not counted', () => {
  const s = setup();
  s.type('abc'); s.type('   '); s.wait();
  assert.deepEqual(s.names(), []);
});

test('nothing runs when Fathom is blocked', () => {
  assert.deepEqual(Object.keys(setup({blocked: true}).listeners), []);
});
