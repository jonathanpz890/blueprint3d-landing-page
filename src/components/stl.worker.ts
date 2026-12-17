/// <reference lib="webworker" />

import { parseSTL } from './STLParser';

const ctx = self as unknown as DedicatedWorkerGlobalScope;

ctx.onmessage = (e: MessageEvent<ArrayBuffer>) => {
  try {
    const buffer = e.data;
    const result = parseSTL(buffer);
    // Send the result back, transferring the heavy float arrays
    ctx.postMessage(
      { success: true, data: result },
      [result.positions.buffer, result.normals.buffer].filter(buffer => buffer instanceof ArrayBuffer)
    );
  } catch (error) {
    ctx.postMessage({ success: false, error: error instanceof Error ? error.message : 'Failed to parse STL' });
  }
};

