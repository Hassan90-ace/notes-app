// api.js — all communication with the backend lives here.
// Each function uses async/await with fetch() to call the REST API.

const BASE_URL = '/api/notes';

// Shared helper: sends a request and handles errors in one place.
async function request(url, options = {}) {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options, // spread operator: copies the options passed in
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || `Request failed (${response.status})`);
  }

  // 204 No Content (used by DELETE) has no body to read
  return response.status === 204 ? null : response.json();
}

export const getNotes = () => request(BASE_URL);

export const createNote = (note) =>
  request(BASE_URL, { method: 'POST', body: JSON.stringify(note) });

export const updateNote = (id, note) =>
  request(`${BASE_URL}/${id}`, { method: 'PUT', body: JSON.stringify(note) });

export const deleteNote = (id) =>
  request(`${BASE_URL}/${id}`, { method: 'DELETE' });
