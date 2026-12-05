import roomsDummy from '../data/rooms.dummy.json';
import propertyDummy from '../data/property.dummy.json';
import { normalizeRoom, filterRooms } from '../utils/normalizeRoom';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL?.trim() || '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function fetchJson(endpoint) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`);
  if (!response.ok) {
    throw new ApiError(response.status, `HTTP ${response.status}: Gagal memuat data dari ${endpoint}`);
  }
  return response.json();
}

/**
 * Mengambil daftar kamar aktif & terverifikasi (GET /api/rooms)
 * Mendukung filter: { status, ac, min_price, max_price }
 */
export async function getRooms(filters = {}) {
  if (!API_BASE_URL) {
    const publicRooms = roomsDummy
      .filter((room) => room.is_active && room.verification_status === 'verified')
      .map(normalizeRoom);
    return filterRooms(publicRooms, filters);
  }

  const params = new URLSearchParams();
  if (filters.status) params.set('status', filters.status);
  if (filters.ac === 'true' || filters.ac === 'false') params.set('ac', filters.ac);
  if (filters.min_price !== undefined && filters.min_price !== '' && filters.min_price !== null) {
    params.set('min_price', String(filters.min_price));
  }
  if (filters.max_price !== undefined && filters.max_price !== '' && filters.max_price !== null) {
    params.set('max_price', String(filters.max_price));
  }

  const queryString = params.toString();
  const endpoint = queryString ? `/api/rooms?${queryString}` : '/api/rooms';
  const result = await fetchJson(endpoint);
  const list = result.data ?? result;
  return Array.isArray(list) ? list.map(normalizeRoom).filter(Boolean) : [];
}

/**
 * Mengambil detail satu kamar berdasarkan kode (GET /api/rooms/:code)
 * Mengembalikan null untuk 404, dan melempar error untuk gangguan jaringan/server.
 */
export async function getRoomByCode(code) {
  if (!code) return null;

  if (!API_BASE_URL) {
    const found = roomsDummy.find(
      (r) =>
        r.code.toLowerCase() === code.toLowerCase() &&
        r.is_active &&
        r.verification_status === 'verified',
    );
    return normalizeRoom(found);
  }

  try {
    const result = await fetchJson(`/api/rooms/${encodeURIComponent(code)}`);
    return normalizeRoom(result.data ?? result);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      return null;
    }
    throw err;
  }
}

/**
 * Mengambil informasi pengaturan kost & WhatsApp (GET /api/property)
 */
export async function getPropertySettings() {
  if (!API_BASE_URL) {
    return propertyDummy;
  }
  const result = await fetchJson('/api/property');
  return result.data ?? null;
}



/**
 * Mencatat interaksi publik (room_view / wa_click) ke POST /api/events (FR-10).
 * Gagal diam-diam agar tidak mengganggu pengalaman pengguna.
 */
export function trackRoomEvent(roomCode, eventType) {
  if (!API_BASE_URL || !roomCode) return;

  fetch(`${API_BASE_URL}/api/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    keepalive: true,
    body: JSON.stringify({ room_code: roomCode, event_type: eventType }),
  }).catch(() => {});
}