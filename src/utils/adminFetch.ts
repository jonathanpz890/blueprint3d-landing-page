export const ADMIN_SESSION_EXPIRED = 'admin-session-expired';
export const ADMIN_SESSION_KEY = 'admin_session_token';

export class AdminSessionExpiredError extends Error {
  constructor() {
    super('Your session has expired. Please sign in again.');
    this.name = 'AdminSessionExpiredError';
  }
}

/** Handle expired sessions consistently for every authenticated management request. */
export async function adminFetch(input: string, init?: RequestInit): Promise<Response> {
  const headers = new Headers(init?.headers);
  const authorization = headers.get('Authorization');
  if (!authorization?.startsWith('Bearer ')) return fetch(input, init);
  const storedToken = localStorage.getItem(ADMIN_SESSION_KEY);
  // Components can retain the token from their render; prefer the latest one
  // renewed by a previous API response.
  if (storedToken) headers.set('Authorization', `Bearer ${storedToken}`);
  const requestToken = headers.get('Authorization')?.slice('Bearer '.length);
  const response = await fetch(input, { ...init, headers });
  const renewedToken = response.headers.get('X-Admin-Session-Token');
  if (
    renewedToken && requestToken &&
    localStorage.getItem(ADMIN_SESSION_KEY) === requestToken
  ) {
    localStorage.setItem(ADMIN_SESSION_KEY, renewedToken);
  }
  if (response.status === 401 && requestToken) {
    // A delayed response from an old session must never log out a new login.
    if (localStorage.getItem(ADMIN_SESSION_KEY) === requestToken) {
      localStorage.removeItem(ADMIN_SESSION_KEY);
      window.dispatchEvent(new Event(ADMIN_SESSION_EXPIRED));
    }
    throw new AdminSessionExpiredError();
  }
  return response;
}
