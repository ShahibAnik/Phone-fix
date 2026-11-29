// The public check-in page must not download the store's repair list:
// it grew every day (slow check-ins) and it held other customers' details.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const page = fs.readFileSync(path.join(__dirname, '..', 'site', 'intake', 'index.html'), 'utf8');
const legacy = fs.readFileSync(path.join(__dirname, '..', 'site', 'assets', 'legacy', 'module-1.js'), 'utf8');

test('check-in page never fetches or caches the repair list', () => {
  assert.doesNotMatch(page, /action=repairs/);
  assert.doesNotMatch(page, /script\.google\.com/);
  assert.doesNotMatch(page, /localStorage\.setItem\('pfSelfIntakeCache'/);
});

test('a sheet download older than a local edit cannot overwrite it', () => {
  assert.match(legacy, /var pullStartedAt = Date\.now\(\);/);
  assert.match(legacy, /if \(dirtyNow\[id\] \|\| \(localPushAt\[id\] \|\| 0\) >= pullStartedAt\) return;/);
});
