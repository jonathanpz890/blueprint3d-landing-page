const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const path = require('node:path');
const Module = require('node:module');

function load(relative) {
  const file = path.resolve(__dirname, '../src', relative);
  const m = new Module(file, module);
  m.filename = file;
  m.require = (id) => {
    if (id === './types') return load('pages/management/types.ts');
    assert.equal(id, '../../utils/quoteCurrency');
    return load('utils/quoteCurrency.ts');
  };
  m._compile(
    ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText,
    file,
  );
  return m.exports;
}
const { sliceLine, createOrder, deleteOrder, orderTotal, updateLine } = load(
  'pages/management/orderActions.ts',
);
const { customerKey, normalizeOrder } = load('pages/management/types.ts');
const customer = { name: 'Studio', email: 'test@example.com', comments: 'Test order' };
const file = new File(['solid sample'], 'lamp.stl');
const line = {
  file,
  material: 'PLA',
  color: '#f97316',
  quantity: 2,
  infill: 20,
  layerHeight: 0.2,
  price: { unit: 25.91, vatRate: 0.18, fileKey: 'job.stl' },
};
test('a slice prices the selected file using its print settings', async () => {
  const price = await sliceLine(
    line,
    '/api',
    async (url, options) => {
      assert.equal(url, '/api/slice');
      assert.equal(options.method, 'POST');
      assert.equal(options.body.get('file').name, file.name);
      assert.equal(options.body.get('layerHeight'), '0.2');
      assert.equal(options.body.get('infill'), '20');
      assert.equal(options.body.get('material'), 'PLA');
      return Response.json({
        success: true,
        data: { fileKey: 'job.stl', pricing: { total: 25.91, currency: 'ILS', vatRate: 0.18 } },
      });
    },
    false,
  );
  assert.deepEqual(price, line.price);
});
test('material costs use shekels per gram, with the same setup and hourly fees', () => {
  const { slicePriceInIls } = load('utils/quoteCurrency.ts');
  for (const [material, expected] of [['PLA', 10], ['PETG', 10], ['TPU', 15]]) {
    const price = slicePriceInIls(material, 100, 3600);
    assert.equal(price.materialCost, expected);
    assert.equal(price.setupCost.toFixed(2), '25.90');
    assert.equal(price.printTimeCost.toFixed(2), '3.33');
    assert.equal(price.vatRate, 0.18);
  }
});
test('manual orders price both PETG files when the slicer returns measurements without pricing', async () => {
  const results = [
    { fileKey: 'first.stl', weightg: 108.71, timeSeconds: 31235.5 },
    { fileKey: 'second.stl', weightg: 171.66, timeSeconds: 21041.2 },
  ];
  const lines = [];
  for (const result of results) {
    const item = { ...line, material: 'PETG', quantity: 1 };
    const send = async () => Response.json({ success: true, data: { ...result, material: 'PETG' } });
    const price = await sliceLine(item, '/api', send, true);
    assert.equal(price.fileKey, result.fileKey);
    lines.push({ ...item, price });
  }
  assert.deepEqual(orderTotal(lines), { subtotal: 128.19, vat: 23.07, total: 151.26 });
});
test('manual pricing rejects incomplete or mismatched slices and malformed server prices', async () => {
  const valid = { fileKey: 'job.stl', weightg: 30, timeSeconds: 1200 };
  for (const patch of [
    { fileKey: '' },
    { weightg: undefined },
    { timeSeconds: -1 },
    { material: 'TPU' },
    { pricing: { total: -1, vatRate: 0.18 } },
  ]) {
    const send = async () => Response.json({ success: true, data: { ...valid, ...patch } });
    await assert.rejects(sliceLine(line, '/api', send, false), /Could not calculate/);
  }
});
test('changes to slice inputs invalidate pricing, while color and quantity reuse it', () => {
  for (const patch of [{ material: 'PETG' }, { infill: 40 }, { layerHeight: 0.12 }])
    assert.equal(orderTotal([updateLine(line, patch)]), null);
  assert.deepEqual(orderTotal([updateLine(line, { quantity: 1, color: '#001122' }), line]), {
    subtotal: 77.73,
    vat: 13.99,
    total: 91.72,
  });
  for (const quantity of [0, 1.2, 101]) assert.equal(orderTotal([{ ...line, quantity }]), null);
});
test('creation references the completed slice and uses the returned order', async () => {
  const saved = await createOrder(
    customer,
    [line],
    '/api',
    async (url, options) => {
      assert.equal(url, '/api/orders');
      assert.equal(options.method, 'POST');
      const body = JSON.parse(options.body);
      assert.deepEqual(body, {
        customer,
        models: [
          {
            name: file.name,
            size: file.size,
            quantity: 2,
            material: 'PLA',
            color: line.color,
            fileKey: 'job.stl',
          },
        ],
      });
      return Response.json({
        success: true,
        data: { ...body, id: 'P3D-110', currency: 'ILS', status: 'pending', totalWithVat: 61.15 },
      });
    },
    false,
  );
  assert.equal(saved.id, 'P3D-110');
  assert.deepEqual(saved.customer, customer);
});
test('manual orders without email keep distinct customers and reuse the same key on retry and re-selection', async () => {
  const sent = [];
  const send = async (_, options) => {
    const body = JSON.parse(options.body);
    sent.push(body.customer);
    return Response.json({
      success: true,
      data: { ...body, id: 'P3D-111', currency: 'ILS', status: 'pending', totalWithVat: 61.15 },
    });
  };
  const draft = { ...customer, email: '  ', phone: '0501234567', manualId: crypto.randomUUID() };
  const submit = (contact) => createOrder(contact, [line], '/api', send, true);
  const first = await submit(draft);
  assert.equal(sent[0].email, `manual-${draft.manualId}@no-email.invalid`);
  assert.equal('manualId' in sent[0], false);
  assert.deepEqual(first.customer, { ...draft, email: '' });
  await submit(draft);
  const reloaded = normalizeOrder({ ...first, customer: sent[0] });
  assert.deepEqual(reloaded.customer, first.customer);
  await submit(reloaded.customer);
  assert.deepEqual(sent[1], sent[0]);
  assert.deepEqual(sent[2], sent[0]);
  const another = await submit({ ...draft, email: '', manualId: crypto.randomUUID() });
  assert.notEqual(customerKey(first.customer), customerKey(another.customer));
  const withEmail = await submit({ ...draft, email: ' test@example.com ' });
  assert.equal(sent[4].email, customer.email);
  assert.equal('manualId' in withEmail.customer, false);
});
test('incomplete and expired slices never produce an order confirmation', async () => {
  let calls = 0;
  const send = async () => {
    calls++;
    return Response.json({ code: 'SLICE_JOB_UNAVAILABLE' }, { status: 400 });
  };
  await assert.rejects(createOrder(customer, [{ ...line, price: undefined }], '/api', send, false));
  assert.equal(calls, 0);
  await assert.rejects(createOrder(customer, [line], '/api', send, false), { code: 'SLICE_JOB_UNAVAILABLE' });
});
test('deletion targets one encoded ID and requires a matching acknowledgement', async () => {
  const id = 'P3D-1234';
  await deleteOrder(
    id,
    '/api',
    async (url, options) => {
      assert.equal(url, '/api/orders/P3D-1234');
      assert.equal(options.method, 'DELETE');
      return Response.json({ success: true, data: { id } });
    },
    false,
  );
  await assert.rejects(
    deleteOrder(id, '/api', async () => Response.json({ success: true, data: { id: 'P3D-9999' } }), false),
  );
  await assert.rejects(
    deleteOrder(
      id,
      '/api',
      async () => Response.json({ error: { code: 'ROUTE_NOT_FOUND' } }, { status: 404 }),
      false,
    ),
    /does not support/,
  );
  await assert.rejects(deleteOrder(id, '/api', async () => new Response('error', { status: 500 }), false));
});
