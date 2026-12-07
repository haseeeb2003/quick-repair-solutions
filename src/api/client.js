export const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

export function resolveMediaUrl(url) {
  if (!url) return '/brand/default-avatar.svg';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:')) {
    return url;
  }
  if (url.startsWith('/uploads/')) {
    return `${API_BASE}${url}`;
  }
  return url;
}

export async function apiRequest(path, options = {}) {
  const token = localStorage.getItem('qrs_token');
  const headers = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    body:
      options.body && !(options.body instanceof FormData) && typeof options.body !== 'string'
        ? JSON.stringify(options.body)
        : options.body
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || data.message || `Request failed (${response.status})`);
  }
  return data;
}

export async function uploadMediaFile(kind, fileOrBlob, filename) {
  const form = new FormData();
  form.append('file', fileOrBlob, filename || (kind === 'audio' ? 'voice-bio.webm' : 'photo.webp'));
  const endpoint = kind === 'audio' ? '/api/uploads/audio' : '/api/uploads/image';
  return apiRequest(endpoint, {
    method: 'POST',
    body: form
  });
}
