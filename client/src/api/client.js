/**
 * Клієнт REST API. Усі запити до сервера проходять через функцію request().
 */
export class ApiError extends Error {
  constructor(message, status, details = []) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function toQuery(params = {}) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') search.set(key, value);
  }
  const query = search.toString();
  return query ? `?${query}` : '';
}

async function request(method, url, body) {
  let response;
  try {
    response = await fetch(`/api${url}`, {
      method,
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
  } catch {
    throw new ApiError('Сервер недоступний. Перевірте, чи запущено сервер (npm start).', 0);
  }

  if (response.status === 204) return null;
  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  if (!response.ok) {
    throw new ApiError(data?.error || `Помилка сервера (${response.status})`, response.status, data?.details || []);
  }
  return data;
}

export const api = {
  meta: () => request('GET', '/meta'),
  stats: () => request('GET', '/stats'),
  generate: (profile) => request('POST', '/generate', profile),

  ideas: {
    list: (params) => request('GET', `/ideas${toQuery(params)}`),
    get: (id) => request('GET', `/ideas/${encodeURIComponent(id)}`),
    create: (idea) => request('POST', '/ideas', idea),
    update: (id, idea) => request('PUT', `/ideas/${encodeURIComponent(id)}`, idea),
    remove: (id) => request('DELETE', `/ideas/${encodeURIComponent(id)}`)
  },

  history: {
    list: () => request('GET', '/history'),
    get: (id) => request('GET', `/history/${encodeURIComponent(id)}`),
    remove: (id) => request('DELETE', `/history/${encodeURIComponent(id)}`),
    clear: () => request('DELETE', '/history')
  },

  favorites: {
    list: () => request('GET', '/favorites'),
    add: (ideaId, note) => request('POST', '/favorites', { ideaId, note }),
    updateNote: (ideaId, note) => request('PATCH', `/favorites/${encodeURIComponent(ideaId)}`, { note }),
    remove: (ideaId) => request('DELETE', `/favorites/${encodeURIComponent(ideaId)}`)
  },

  recipients: {
    list: () => request('GET', '/recipients'),
    get: (id) => request('GET', `/recipients/${encodeURIComponent(id)}`),
    upcoming: (days = 60) => request('GET', `/recipients/upcoming?days=${days}`),
    create: (recipient) => request('POST', '/recipients', recipient),
    update: (id, recipient) => request('PUT', `/recipients/${encodeURIComponent(id)}`, recipient),
    remove: (id) => request('DELETE', `/recipients/${encodeURIComponent(id)}`)
  }
};
