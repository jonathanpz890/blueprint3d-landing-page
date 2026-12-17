const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const vm = require('node:vm');
const ts = require('../node_modules/typescript');

function setup(status, token = 'expired', replacement) {
  let stored = token;
  let events = 0;
  const module = { exports: {} };
  const source = readFileSync(resolve(__dirname, '../src/utils/adminFetch.ts'), 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  vm.runInNewContext(code, {
    exports: module.exports, module, Headers, Event,
    localStorage: { getItem: () => stored, removeItem: () => { stored = null; } },
    window: { dispatchEvent: () => { events++; } },
    fetch: async () => { if (replacement) stored = replacement; return new Response(null, { status }); }
  });
  return { ...module.exports, stored: () => stored, events: () => events };
}

test('401 clears expired session and notifies management once for concurrent failures', async () => {
  const env = setup(401);
  const request = () => env.adminFetch('/orders', { headers: { Authorization: 'Bearer expired' } });
  await assert.rejects(request(), { name: 'AdminSessionExpiredError' });
  await assert.rejects(request(), { name: 'AdminSessionExpiredError' });
  assert.equal(env.stored(), null);
  assert.equal(env.events(), 1);
});

test('a delayed 401 cannot clear a newly signed-in session', async () => {
  const env = setup(401, 'expired', 'new-session');
  await assert.rejects(env.adminFetch('/orders', { headers: { Authorization: 'Bearer expired' } }));
  assert.equal(env.stored(), 'new-session');
  assert.equal(env.events(), 0);
});

for (const status of [200, 403, 500]) {
  test(`HTTP ${status} preserves the session and response`, async () => {
    const env = setup(status);
    const response = await env.adminFetch('/orders', { headers: { Authorization: 'Bearer expired' } });
    assert.equal(response.status, status);
    assert.equal(env.stored(), 'expired');
    assert.equal(env.events(), 0);
  });
}

test('public request failure does not expire the admin session', async () => {
  const env = setup(401);
  assert.equal((await env.adminFetch('/filaments')).status, 401);
  assert.equal(env.events(), 0);
});
