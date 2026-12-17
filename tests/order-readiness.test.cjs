const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('../node_modules/typescript');

function load(relative) {
  const file = path.resolve(__dirname, '../src', relative);
  const m = new Module(file, module);
  m.filename = file;
  m.paths = Module._nodeModulePaths(path.dirname(file));
  m._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, file);
  return m.exports;
}

const { orderModelsAreReady } = load('utils/order-readiness.ts');

test('orders require every model to have a completed slice file reference', () => {
  const ready = (fileKey) => ({ slicing: false, error: null, slicedData: { fileKey } });

  assert.equal(orderModelsAreReady([]), false);
  assert.equal(orderModelsAreReady([ready('a.stl'), ready('b.stl')]), true);
  assert.equal(orderModelsAreReady([ready('a.stl'), ready(undefined)]), false);
  assert.equal(orderModelsAreReady([{ ...ready('a.stl'), slicing: true }]), false);
  assert.equal(orderModelsAreReady([{ ...ready('a.stl'), error: 'Slice failed' }]), false);
});
