const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');

function load(file) {
  const mod = new Module(file, module);
  mod.filename = file;
  mod.require = id => load(path.resolve(path.dirname(file), id + '.ts'));
  mod._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, file);
  return mod.exports;
}

const { requestSlice, submitPrintRequest } = load(path.resolve(__dirname, '../src/pages/quote/checkout.ts'));
const { slicePriceInIls, orderReceipt } = load(path.resolve(__dirname, '../src/utils/quoteCurrency.ts'));
const bytes = fs.readFileSync(path.resolve(__dirname, '../public/models/chess_pawn.stl'));
const customer = { name: '  Test ', phone: '', email: ' test@example.com ', comments: 'sample' };
const sample = {
  file: new File([bytes], 'one.stl'),
  modelData: { boundingBox: { width: 10, height: 20, depth: 30 } },
  name: 'one.stl', size: bytes.length, material: 'PETG', color: '#ffffff',
  infill: 20, layerHeight: 0.2, quantity: 1, slicing: false, error: null,
};
const measurement = { weightg: 108.71, timeSeconds: 31235.5, fileKey: 'one.stl', material: 'PETG' };
const complete = { ...sample, slicedData: measurement };
const success = data => Response.json({ success: true, data });

test('two STL uploads create a references-only request, and confirmation uses the saved price', async () => {
  const slices = [measurement, {
    ...measurement, fileKey: 'two.stl', weightg: 171.66, timeSeconds: 21041.2,
    pricing: slicePriceInIls('PETG', 171.66, 21041.2),
  }];
  const models = [];
  for (const slice of slices) {
    const model = { ...sample, file: new File([bytes], slice.fileKey), name: slice.fileKey };
    const slicedData = await requestSlice('/api', model, async (url, init) => {
      assert.equal(url, '/api/slice');
      assert.equal(init.method, 'POST');
      const file = init.body.get('file');
      assert.equal(file.name, model.name);
      assert.deepEqual(Buffer.from(await file.arrayBuffer()), bytes);
      assert.equal(init.body.get('material'), 'PETG');
      assert.equal(init.body.get('infill'), '20');
      assert.equal(init.body.get('layerHeight'), '0.2');
      return success(slice);
    });
    models.push({ ...model, slicedData });
  }
  const saved = await submitPrintRequest('/api', customer, models, undefined, async (url, init) => {
    assert.equal(url, '/api/orders');
    assert.equal(init.method, 'POST');
    const payload = JSON.parse(init.body);
    assert.deepEqual(payload.customer, { ...customer, name: 'Test', email: 'test@example.com' });
    assert.deepEqual(payload.models, slices.map(({ fileKey }) => ({
      fileKey, name: fileKey, size: bytes.length, material: 'PETG', color: '#ffffff', quantity: 1,
    })));
    return success({ id: 'saved-1', totalWithVat: 151.30, currency: 'ILS' });
  });
  assert.deepEqual(saved, { status: 'saved', receipt: { id: 'saved-1', totalIls: 151.30 } });
});

test('invalid slice data never advances checkout', async () => {
  const pricing = slicePriceInIls('PETG', 10, 600);
  for (const patch of [
    { material: 'PLA' }, { timeSeconds: -1 }, { weightg: null }, { fileKey: ' ' },
    { pricing: { ...pricing, total: -2 } }, { pricing: { ...pricing, vatRate: 18 } },
    { pricing: { ...pricing, currency: 'EUR' } }, { pricing: { ...pricing, setupCost: null } },
  ]) {
    await assert.rejects(requestSlice('/api', sample, async () => success({ ...measurement, ...patch })));
  }
});

test('incomplete, oversized and duplicate batches are blocked before a POST', async () => {
  let calls = 0;
  const send = async () => { calls++; return success({ id: 'unexpected' }); };
  const oversized = Array.from({ length: 101 }, (_, i) => ({ ...sample, slicedData: {fileKey: i + '.stl'} }));
  for (const models of [[], [sample], [complete, complete], oversized]) {
    await assert.rejects(submitPrintRequest('/api', customer, models, undefined, send));
  }
  assert.equal(calls, 0);
});

test('expired and conflicting orders are distinguished from unconfirmed submissions', async () => {
  for (const [code, status] of [['SLICE_JOB_UNAVAILABLE', 'expired'], ['ORDER_ALREADY_SUBMITTED', 'conflict'], ['FILAMENT_UNAVAILABLE', 'unavailable']]) {
    const result = await submitPrintRequest('/api', customer, [complete], undefined,
      async () => Response.json({ code }, { status: 400 }));
    assert.equal(result.status, status);
  }
  for (const reply of [success({ id: ' ' }), Response.json({ success: false }), new Response('offline', { status: 503 })]) {
    await assert.rejects(submitPrintRequest('/api', customer, [complete], undefined, async () => reply));
  }
});

test('legacy receipts keep the real reference without presenting an unverified amount', () => {
  for (const extra of [{}, {currency: 'ILS', totalWithVat: -1}, {totalWithVat: 10}]) {
    assert.deepEqual(orderReceipt({ success: true, data: { id: 'job', ...extra } }), { id: 'job', totalIls: null });
  }
  assert.equal(orderReceipt({ success: true, data: { id: 'job', currency: 'USD', totalWithVat: 10 } }).totalIls, 37);
});
