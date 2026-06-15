const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data as T;
}

export const api = {
  dashboard: () => request<any>('/dashboard'),
  products: () => request<any>('/products'),
  settings: () => request<any>('/settings'),
  saveSettings: (body: any) => request<any>('/settings', { method: 'PUT', body: JSON.stringify(body) }),
  runPricing: () => request<any>('/pricing/run', { method: 'POST' }),
};
