import { orderModelsAreReady, validSlice, type OrderSliceState } from '../../utils/order-readiness';
import { orderReceipt } from '../../utils/quoteCurrency';
import type { ContactDetails } from './OrderContactForm';

type Model = OrderSliceState & {
  name: string;
  size: number;
  material: string;
  color: string;
  quantity: number;
};

export async function requestSlice(
  api: string,
  model: {
    file: File;
    material: string;
    infill: number;
    layerHeight: number;
    modelData: { boundingBox: { width: number; height: number; depth: number } };
  },
  send = fetch,
) {
  const body = new FormData();
  body.append('file', model.file);
  body.append('material', model.material);
  body.append('infill', String(model.infill));
  body.append('layerHeight', String(model.layerHeight));
  for (const axis of ['width', 'height', 'depth'] as const) {
    body.append(axis, String(model.modelData.boundingBox[axis]));
  }
  const response = await send(api + '/slice', {
    method: 'POST',
    body,
    signal: AbortSignal.timeout(180000),
  });
  const result = await response.json();
  if (!response.ok || result?.success !== true || !validSlice(result.data, model.material)) {
    throw new Error(result?.error || 'Invalid slice');
  }
  return result.data;
}

export async function submitPrintRequest(
  api: string,
  form: ContactDetails,
  models: Model[],
  source?: { thingiverseUrl: string; thingiverseName: string },
  send = fetch,
) {
  if (!orderModelsAreReady(models)) throw new Error('Missing or duplicate slice reference');
  const response = await send(api + '/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(45000),
    body: JSON.stringify({
      customer: {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        comments: form.comments,
      },
      models: models.map(({ name, size, material, color, quantity, slicedData }) => ({
        name, size, material, color, quantity, fileKey: slicedData!.fileKey,
      })),
      ...source,
    }),
  });
  const result = await response.json();
  if (!response.ok) {
    if (result?.code === 'SLICE_JOB_UNAVAILABLE' ||
        result?.error === 'Each order model must reference a recent completed slice job')
      return { status: 'expired' } as const;
    if (result?.code === 'FILAMENT_UNAVAILABLE') return { status: 'unavailable' } as const;
    if (result?.code === 'ORDER_ALREADY_SUBMITTED') return { status: 'conflict' } as const;
    throw new Error('Request unconfirmed');
  }
  const receipt = orderReceipt(result);
  if (!receipt) throw new Error('Request unconfirmed');
  return { status: 'saved', receipt } as const;
}
