/**
 * Central API config — reads from VITE_API_URL env variable.
 * Set this in .env for local dev, and in Netlify env vars for production.
 */
const SERVER_BASE = (import.meta.env.VITE_API_URL?.trim() || 'http://localhost:3000/api/v1/blueprint').replace(/\/+$/, '');

export const API_BASE = `${SERVER_BASE}/api`;
export { SERVER_BASE };
