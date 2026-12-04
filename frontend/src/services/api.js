import roomsDummy from '../data/rooms.dummy.json';
import propertyDummy from '../data/property.dummy.json';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.trim() || '';

async function fetchJson(endpoint) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: Gagal memuat data dari ${endpoint}`);
  }
  return response.json();
}

/**
 * Mengambil daftar kamar aktif & terverifikasi (GET /api/rooms)
 */
export async function getRooms() {
  if (!API_BASE_URL) {
    return roomsDummy.filter(
      (room) => room.is_active && room.verification_status === 'verified'
    );
  }
  const result = await fetchJson('/api/rooms');
  return result.data ?? result;
}

/**
 * Mengambil detail satu kamar berdasarkan kode (GET /api/rooms/:code)
 */
export async function getRoomByCode(code) {
  if (!API_BASE_URL) {
    return (
      roomsDummy.find(
        (r) =>
          r.code.toLowerCase() === code?.toLowerCase() &&
          r.is_active &&
          r.verification_status === 'verified'
      ) || null
    );
  }
  try {
    const result = await fetchJson(`/api/rooms/${encodeURIComponent(code)}`);
    return result.data ?? result;
  } catch {
    return null;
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
  return result.data ?? result;
}