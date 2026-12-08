// Small wrapper around fetch used by every page.
// Base URL comes from the Vite env variable VITE_API_URL.
const API_URL = import.meta.env.VITE_API_URL;

export async function apiFetch(path, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let data = {};
  try {
    data = await response.json();
  } catch {
    // response had no JSON body
  }

  if (!response.ok) {
    const error = new Error(data.message || 'Request failed');
    error.status = response.status; // pages use this to detect 401
    throw error;
  }
  return data;
}
