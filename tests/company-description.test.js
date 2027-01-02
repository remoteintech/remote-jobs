import assert from 'node:assert/strict';
import test from 'node:test';
import companyData from '../src/companies/companies.11tydata.js';

const describe = body => companyData.eleventyComputed.description({page: {rawInput: body}});

test('company descriptions are plain text', () => {
  assert.equal(describe('\n## Company blurb\n\n> Acme moves > 5 vans.\n\n_**Fast.**_\n'), 'Acme moves > 5 vans. Fast.');
  assert.equal(describe('\n## Company blurb\n\n[FMX][1] makes software.\n'), 'FMX makes software.');
  assert.equal(describe('\n## Company blurb\n\n[AIV](https://a.example)<sup>\\[1\\]</sup> makes calls.\n'), 'AIV[1] makes calls.');
  assert.equal(describe("\n## Company blurb\n\nWe're small & remote.\n"), "We're small & remote.");
});

test('only real tags are stripped, and autolinks keep their address', () => {
  assert.equal(describe('\n## Company blurb\n\nFor teams of <50 people and >10 offices.\n'), 'For teams of <50 people and >10 offices.');
  assert.equal(describe('\n## Company blurb\n\nTry it at <https://mixmax.com>.\n'), 'Try it at https://mixmax.com.');
  assert.equal(describe('\n## Company blurb\n\nAcme<br/> ships <!-- [1] --><em>fast</em>.\n'), 'Acme ships fast.');
});

test('HTML entities are decoded once', () => {
  assert.equal(describe('\n## Company blurb\n\nR&amp;D for &quot;A&nbsp;B&quot; isn&#39;t &lt;slow&gt;.\n'), 'R&D for "A B" isn\'t <slow>.');
  assert.equal(describe('\n## Company blurb\n\nWrite &amp;lt; in HTML.\n'), 'Write &lt; in HTML.');
});

test('a profile without a blurb heading uses its first paragraph', () => {
  assert.equal(describe('\nSlack is a messaging app.\n\n## Remote status\n'), 'Slack is a messaging app.');
});
