import { apiCustomer, normalizeOrder, type Order } from './types';
import { legacyPriceToIls, slicePriceInIls } from '../../utils/quoteCurrency';

export type SendOrderRequest = (url: string, init: RequestInit) => Promise<Response>;

type Price = { fileKey: string; unit: number; vatRate: number };
export type OrderLine = {
  id: string;
  file: File;
  material: string;
  color: string;
  quantity: number;
  infill: number;
  layerHeight: number;
  price?: Price;
};

export function updateLine(line: OrderLine, patch: Partial<OrderLine>): OrderLine {
  const next = { ...line, ...patch };
  if (
    next.material !== line.material ||
    next.layerHeight !== line.layerHeight ||
    next.infill !== line.infill ||
    next.file !== line.file
  ) {
    next.price = undefined;
  }
  return next;
}

const money = (n: number) => Number(n.toFixed(2));

export function orderTotal(lines: OrderLine[]) {
  if (
    !lines.length ||
    lines.some(
      (line) => !line.price || !Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > 100,
    )
  )
    return null;
  const subtotal = money(lines.reduce((sum, line) => sum + money(line.price!.unit * line.quantity), 0));
  const vat = money(subtotal * lines[0].price!.vatRate);
  return { subtotal, vat, total: money(subtotal + vat) };
}

export class OrderActionError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

async function readResult(response: Response, fallback: string) {
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.success !== true) {
    const message = payload?.message ?? payload?.error?.message ?? payload?.error;
    throw new OrderActionError(
      payload?.code ?? payload?.error?.code ?? 'FAILED',
      typeof message === 'string' ? message : fallback,
    );
  }
  return payload.data;
}

export async function sliceLine(
  line: OrderLine,
  api: string,
  send: (url: string, init: RequestInit) => Promise<Response>,
  he: boolean,
): Promise<Price> {
  const body = new FormData();
  body.append('file', line.file);
  body.append('material', line.material);
  body.append('infill', String(line.infill));
  body.append('layerHeight', String(line.layerHeight));
  const failure = he ? 'חישוב המחיר נכשל. נסו שוב.' : 'Could not calculate the price. Try again.';
  const data = await readResult(await send(api + '/slice', { method: 'POST', body }), failure);
  if (typeof data?.fileKey !== 'string' || !data.fileKey.trim()) throw Error(failure);
  const { fileKey, weightg, timeSeconds } = data;
  let pricing = data.pricing;
  if (pricing == null) {
    const { material } = line;
    if (
      (material !== 'PLA' && material !== 'PETG' && material !== 'TPU') ||
      (data.material != null && data.material !== material) ||
      !Number.isFinite(weightg) ||
      weightg < 0 ||
      !Number.isFinite(timeSeconds) ||
      timeSeconds < 0
    )
      throw Error(failure);
    pricing = slicePriceInIls(material, weightg, timeSeconds);
  }
  if (
    !Number.isFinite(pricing.total) ||
    pricing.total < 0 ||
    !Number.isFinite(pricing.vatRate) ||
    pricing.vatRate < 0
  )
    throw Error(failure);
  return {
    fileKey,
    unit: pricing.currency === 'ILS' ? pricing.total : legacyPriceToIls(pricing.total),
    vatRate: pricing.vatRate,
  };
}

export async function createOrder(
  customer: Order['customer'],
  lines: OrderLine[],
  api: string,
  send: SendOrderRequest,
  he: boolean,
): Promise<Order> {
  const failure = he
    ? 'לא התקבל אישור להזמנה. בדקו את התור לפני ניסיון נוסף.'
    : 'Order unconfirmed. Check the queue before retrying.';
  if (!orderTotal(lines) || lines.some((line) => !line.price?.fileKey)) throw Error(failure);
  const models = lines.map(({ file, material, color, quantity, price }) => ({
    name: file.name,
    size: file.size,
    material,
    color,
    quantity,
    fileKey: price!.fileKey,
  }));
  const data = await readResult(
    await send(api + '/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customer: apiCustomer(customer), models }),
    }),
    failure,
  );
  if (
    typeof data?.id !== 'string' ||
    !data.id ||
    !data.customer ||
    !Array.isArray(data.models) ||
    !Number.isFinite(data.totalWithVat) ||
    !data.status
  )
    throw Error(failure);
  return normalizeOrder(data);
}

export async function deleteOrder(id: string, api: string, send: SendOrderRequest, he: boolean) {
  const failure = he
    ? 'מחיקת ההזמנה לא אושרה. רעננו את התור ונסו שוב.'
    : 'Deletion unconfirmed. Refresh the queue and try again.';
  try {
    const response = await send(api + '/orders/' + encodeURIComponent(id), { method: 'DELETE' });
    if (response.status === 204) return;
    const result = await readResult(response, failure);
    if (result?.id !== id) throw Error(failure);
  } catch (err) {
    if (err instanceof OrderActionError && err.code === 'ROUTE_NOT_FOUND') {
      throw Error(
        he
          ? 'השרת עדיין לא תומך במחיקת הזמנות. ההזמנה לא נמחקה.'
          : 'The server does not support order deletion yet. The order was kept.',
        { cause: err },
      );
    }
    throw err;
  }
}
