import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const read = path => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');
const css = read('assets/css/global/base/variables.css');
const tokens = Object.fromEntries(
  JSON.parse(read('_data/designTokens/colors.json')).items.map(c => [`--color-${c.name.toLowerCase().replaceAll(' ', '-')}`, c.value])
);
const declarations = block => Object.fromEntries([...block.matchAll(/(--color-[\w-]+):\s*([^;]+);/g)].map(m => [m[1], m[2]]));
const block = start => css.slice(css.indexOf(start), css.indexOf('}', css.indexOf(start)));
const light = {...tokens, ...declarations(block("/* Light theme */"))};
const darkSystem = declarations(block('@media (prefers-color-scheme: dark)'));
const darkChosen = declarations(block(":root[data-theme='dark']"));
const themes = {light, 'dark (system)': {...light, ...darkSystem}, 'dark (chosen)': {...light, ...darkChosen}};
const resolve = (theme, name) => {
  const value = theme[name];
  return value?.startsWith('var(') ? resolve(theme, value.slice(4, -1)) : value;
};
const luminance = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
  .map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

// [text, background]
const pairs = [
  ['text', 'bg'], ['text', 'bg-accent'], ['text-accent', 'bg'], ['text-accent', 'bg-accent'],
  ['primary', 'bg'], ['primary', 'bg-accent'], ['secondary', 'bg'], ['tertiary-text', 'bg'],
  ['on-primary', 'primary'], ['on-secondary', 'secondary'], ['dark', 'highlight'], ['dark', 'tertiary']
];

test('the two dark theme blocks are identical', () => {
  assert.deepEqual(darkSystem, darkChosen);
});

for (const [name, theme] of Object.entries(themes)) {
  test(`text colours are readable: ${name}`, () => {
    for (const [text, background] of pairs) {
      const [a, b] = [resolve(theme, `--color-${text}`), resolve(theme, `--color-${background}`)];
      assert.ok(a && b, `${text} on ${background} is not defined`);
      assert.ok(contrast(a, b) >= 4.5, `${text} on ${background} is ${contrast(a, b).toFixed(2)}:1`);
    }
  });
}
