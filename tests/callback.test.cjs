const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

const { outputText } = ts.transpileModule(fs.readFileSync(require.resolve('../src/pages/home/requestCallback.ts'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});

function submit(fetch) {
  const exports = {};
  vm.runInNewContext(outputText, { exports, fetch, AbortSignal });
  const fields = new FormData();
  fields.set('name', '  Test  ');
  fields.set('phone', '050-0000000');
  fields.set('email', 'test@example.org');
  return exports.requestCallback('/api', fields, true);
}

test('callback sends labeled contact details even without an optional message', async () => {
  const id = await submit(async (url, options) => {
    assert.equal(url, '/api/modeling-requests');
    assert.equal(options.method, 'POST');
    const body = JSON.parse(options.body);
    assert.equal(body.name, 'Test');
    assert.equal(body.email, 'test@example.org');
    assert.equal(body.phone, '050-0000000');
    assert.match(body.projectName, /שיחה חוזרת/);
    assert.equal(body.description, body.projectName);
    return Response.json({ success: true, data: { id: 'MDL-123456' } }, { status: 201 });
  });
  assert.equal(id, 'MDL-123456');
});

test('callback rejects unconfirmed submissions', async () => {
  await assert.rejects(submit(async () => Response.json({ success: true, data: {} })));
  await assert.rejects(submit(async () => new Response(null, { status: 500 })));
  await assert.rejects(submit(async () => { throw new Error('Offline'); }));
});
