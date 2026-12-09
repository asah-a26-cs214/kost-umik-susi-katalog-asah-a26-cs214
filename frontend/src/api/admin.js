// Helper API admin menggunakan pola request dan cookie session yang sama dengan api/auth.js
import { createAdminApiError, createNetworkError } from '../utils/adminError';

const API_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');

let unauthorizedHandler = null;

/**
 * Daftarkan callback yang dipanggil saat respons admin mengembalikan 401 (sesi berakhir).
 */
export function setAdminUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === 'function' ? handler : null;
}

async function requestRaw(path, options = {}) {
  const isFormData = options.body instanceof FormData;
  const headers = isFormData
    ? { ...(options.headers || {}) }
    : { 'Content-Type': 'application/json', ...(options.headers || {}) };

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      credentials: 'include',
      ...options,
      headers,
    });
  } catch {
    throw createNetworkError();
  }

  let json = null;
  try {
    json = await res.json();
  } catch {
    // respons kosong
  }

  if (!res.ok) {
    const err = createAdminApiError(res.status, json);
    if (res.status === 401 && unauthorizedHandler) {
      unauthorizedHandler(err);
    }
    throw err;
  }

  return json;
}

async function request(path, options = {}) {
  const json = await requestRaw(path, options);
  return json?.data ?? null;
}

// GET /api/admin/summary -> { data: { total_active, available, occupied, unconfirmed, last_updated }, unconfirmed_rooms }
export async function getAdminSummary() {
  const json = await requestRaw('/api/admin/summary');
  return {
    summary: json?.data ?? {
      total_active: 0,
      available: 0,
      occupied: 0,
      unconfirmed: 0,
      last_updated: null,
    },
    unconfirmedRooms: Array.isArray(json?.unconfirmed_rooms) ? json.unconfirmed_rooms : [],
  };
}

// GET /api/admin/facilities
export async function getAdminFacilities() {
  const data = await request('/api/admin/facilities');
  return Array.isArray(data) ? data : [];
}

// GET /api/admin/rooms
export async function getAdminRooms() {
  const data = await request('/api/admin/rooms');
  return Array.isArray(data) ? data : [];
}

// POST /api/admin/rooms
export function createAdminRoom(payload) {
  return request('/api/admin/rooms', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// PUT /api/admin/rooms/:id
export function updateAdminRoom(id, payload) {
  return request(`/api/admin/rooms/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

// DELETE /api/admin/rooms/:id
export function deleteAdminRoom(id) {
  return requestRaw(`/api/admin/rooms/${id}`, {
    method: 'DELETE',
  });
}

// PATCH /api/admin/rooms/:id/status
export function updateRoomStatus(id, status) {
  return request(`/api/admin/rooms/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

// POST /api/admin/rooms/:id/photos (multipart field "photos")
export async function uploadRoomPhotos(roomId, files) {
  const formData = new FormData();
  for (const file of files) {
    formData.append('photos', file);
  }
  const data = await request(`/api/admin/rooms/${roomId}/photos`, {
    method: 'POST',
    body: formData,
  });
  return Array.isArray(data) ? data : [];
}

// PATCH /api/admin/rooms/:id/photos/:photoId
export function updateRoomPhoto(roomId, photoId, payload) {
  return request(`/api/admin/rooms/${roomId}/photos/${photoId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

// DELETE /api/admin/rooms/:id/photos/:photoId
export function deleteRoomPhoto(roomId, photoId) {
  return request(`/api/admin/rooms/${roomId}/photos/${photoId}`, {
    method: 'DELETE',
  });
}

// GET /api/admin/property
export function getAdminProperty() {
  return request('/api/admin/property');
}

// PUT /api/admin/property
export function updateAdminProperty(payload) {
  return request('/api/admin/property', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}
