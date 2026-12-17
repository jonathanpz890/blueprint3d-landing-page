export async function requestCallback(api: string, fields: FormData, he: boolean) {
  const read = (key: string) => String(fields.get(key) || '').trim();
  const title = he ? 'בקשה לשיחה חוזרת מדף הבית' : 'Homepage callback request';
  const response = await fetch(api + '/modeling-requests', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: read('name'),
      email: read('email'),
      phone: read('phone'),
      projectName: title,
      description: read('message') || title,
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw Error('Callback request failed');
  const result = await response.json();
  const id = result?.data?.id;
  if (result?.success !== true || typeof id !== 'string' || !id.trim())
    throw Error('Missing callback confirmation');
  return id;
}
