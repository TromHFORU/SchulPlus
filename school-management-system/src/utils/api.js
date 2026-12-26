export const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

let refreshPromise = null;

async function requestNewToken() {
  const refresh = localStorage.getItem('refresh_token');
  if (!refresh) return null;

  const res = await fetch(`${API_BASE}/auth/refresh/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh }),
  });

  if (!res.ok) return null;

  const data = await res.json();
  localStorage.setItem('access_token', data.access);
  // Django may rotate refresh tokens; keep the new one if it is sent
  if (data.refresh) localStorage.setItem('refresh_token', data.refresh);
  return data.access;
}

// Requests that fail at the same time share one refresh call
function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = requestNewToken().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

export async function authFetch(endpoint, options = {}) {
  const makeRequest = (token) => {
    const isFormData = options.body instanceof FormData;
    const headers = {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    };
    return fetch(`${API_BASE}${endpoint}`, { ...options, headers });
  };

  let response = await makeRequest(localStorage.getItem('access_token'));

  // If access token expired, refresh once and retry original request
  if (response.status === 401) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      response = await makeRequest(newToken);
    } else {
      localStorage.clear();
      window.location.reload();
    }
  }

  return response;
}

export async function downloadAuthPdf(endpoint, filename) {
  const res = await authFetch(endpoint);
  if (!res.ok) return false;

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return true;
}