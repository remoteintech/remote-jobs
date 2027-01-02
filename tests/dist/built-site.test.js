import assert from 'node:assert/strict';
import {existsSync, globSync, readFileSync} from 'node:fs';
import test from 'node:test';

const page = path => readFileSync(`dist/${path}`, 'utf8');
const pages = globSync('dist/**/*.html');
const companies = globSync('src/companies/*.md').length;

test('titles and descriptions are escaped once and have no Markdown left over', () => {
  const wrong = pages.filter(file => {
    const html = readFileSync(file, 'utf8');
    const text = [/<title>([^<]*)/, /name="description" content="([^"]*)/].map(r => html.match(r)?.[1] ?? '').join('\n');
    return /&amp;(#\d+|[a-z]+);/.test(text) || /^(&gt;|>)/m.test(text);
  });
  assert.deepEqual(wrong, []);
});

test('the homepage shows the real company count and working tech links', () => {
  const html = page('index.html');
  assert.match(html, new RegExp(`name="description" content="[^"]*Browse ${companies} companies`));
  assert.match(html, new RegExp(`<strong>${companies}</strong>`));
  const links = [...html.matchAll(/href="([^"]+)" class="tech-tag"/g)].map(m => m[1]);
  assert.equal(links.length, 11);
  for (const link of links) assert.ok(existsSync(`dist${link}index.html`), link);
});

test('every type size that is used is defined', () => {
  const css = pages.map(file => readFileSync(file, 'utf8')).join('\n');
  const used = new Set([...css.matchAll(/var\((--size-step-[\w-]+)/g)].map(m => m[1]));
  const undefinedSizes = [...used].filter(name => !css.includes(`${name}:`));
  assert.deepEqual(undefinedSizes, []);
});

test('only the live site is counted, and search text is kept out of `q`', () => {
  assert.match(page('index.html'), /data-included-domains="remoteintech\.company"/);
  // Only this site's own links: a company's careers URL may well contain /search/?q=.
  const ownLink = /["'](?:https:\/\/remoteintech\.company)?\/(?:search|companies)\/\?q=/;
  const linked = pages.filter(file => ownLink.test(readFileSync(file, 'utf8')));
  assert.deepEqual(linked, []);
  const script = page('search/index.html').match(/<script>([^<]*params\.has\('q'\)[^<]*)<\/script>/)[1];
  const cases = [
    ['?q=a%20b', '', '/search/?query=a+b'],
    ['?q=x&query=y', '', '/search/?query=y'],
    ['?query=z', '', null],
    ['?q=x&y=1', '#h', '/search/?y=1&query=x#h']
  ];
  for (const [before, hash, after] of cases) {
    let result = null;
    new Function('location', 'history', script)({search: before, pathname: '/search/', hash}, {replaceState: (a, b, url) => (result = url)});
    assert.equal(result, after);
  }
});
