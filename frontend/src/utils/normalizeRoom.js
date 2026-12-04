/**
 * Mengambil label teks fasilitas secara aman, baik berbentuk string (dummy)
 * maupun objek { id, name, icon } (respons Backend API).
 */
export function getFacilityName(facility) {
  if (typeof facility === 'string') return facility.trim();
  if (facility && typeof facility.name === 'string') return facility.name.trim();
  return '';
}

/**
 * Menormalkan satu data kamar agar konsisten antara format dummy lokal
 * dan respons REST API backend (rooms.js).
 */
export function normalizeRoom(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const photos = Array.isArray(raw.photos)
    ? raw.photos
        .filter((p) => p && typeof p.url === 'string' && p.url.trim() !== '')
        .map((p, idx) => ({
          id: p.id ?? idx + 1,
          url: p.url.trim(),
          is_cover: Boolean(p.is_cover),
          sort_order: Number.isFinite(p.sort_order) ? p.sort_order : idx,
        }))
        .sort((a, b) => a.sort_order - b.sort_order)
    : [];

  const coverFromPhotos = photos.find((p) => p.is_cover)?.url ?? photos[0]?.url ?? '';
  const coverPhoto =
    typeof raw.cover_photo === 'string' && raw.cover_photo.trim() !== ''
      ? raw.cover_photo.trim()
      : coverFromPhotos;

  const facilities = Array.isArray(raw.facilities)
    ? raw.facilities
        .map((item, idx) => {
          if (typeof item === 'string') {
            const name = item.trim();
            return name ? { id: `facility-${idx}-${name}`, name, icon: null } : null;
          }
          if (item && typeof item === 'object' && typeof item.name === 'string') {
            const name = item.name.trim();
            return name ? { id: item.id ?? `facility-${idx}-${name}`, name, icon: item.icon ?? null } : null;
          }
          return null;
        })
        .filter(Boolean)
    : [];

  return {
    ...raw,
    cover_photo: coverPhoto,
    photos,
    facilities,
  };
}

/**
 * Menyaring daftar kamar berdasarkan parameter filter yang sama dengan
 * query backend GET /api/rooms (status, ac, min_price, max_price).
 */
export function filterRooms(rooms, filters = {}) {
  if (!Array.isArray(rooms)) return [];

  const { status, ac, min_price: minPrice, max_price: maxPrice } = filters;

  return rooms.filter((room) => {
    if (status && room.status !== status) return false;

    if (ac === 'true' || ac === true) {
      if (!room.has_ac) return false;
    } else if (ac === 'false' || ac === false) {
      if (room.has_ac) return false;
    }

    const minNum = minPrice !== '' && minPrice !== undefined && minPrice !== null ? Number(minPrice) : null;
    if (minNum !== null && Number.isFinite(minNum) && room.price_monthly < minNum) {
      return false;
    }

    const maxNum = maxPrice !== '' && maxPrice !== undefined && maxPrice !== null ? Number(maxPrice) : null;
    if (maxNum !== null && Number.isFinite(maxNum) && room.price_monthly > maxNum) {
      return false;
    }

    return true;
  });
}
