// Helper autentikasi admin. Salin ke frontend/src/api/auth.js
// Butuh VITE_API_BASE_URL di frontend/.env, contoh: VITE_API_BASE_URL=http://localhost:3000

const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

async function request(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    credentials: 'include', // wajib, supaya cookie sesi ikut terkirim
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  let json = null;
  try {
    json = await res.json();
  } catch {
    // respons kosong
  }

  if (!res.ok) {
    const message =
      json?.error ||
      (json?.details?.[0]?.message ?? `Permintaan gagal (${res.status})`);
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }

  return json?.data ?? null;
}

export function login(email, password) {
  return request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function logout() {
  return request('/api/auth/logout', { method: 'POST' });
}

// Mengembalikan data admin jika sesi aktif, atau null jika belum login.
export async function getCurrentAdmin() {
  try {
    return await request('/api/auth/me');
  } catch (err) {
    if (err.status === 401) return null;
    throw err;
  }
}

export function createAdmin(email, password) {
  return request('/api/admin/users', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function listAdmins() {
  return request('/api/admin/users');
}
