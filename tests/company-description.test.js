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

test('a profile without a blurb heading uses its first paragraph', () => {
  assert.equal(describe('\nSlack is a messaging app.\n\n## Remote status\n'), 'Slack is a messaging app.');
});
