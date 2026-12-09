const CODE_REGEX = /^[A-Za-z0-9-]+$/;
const WA_REGEX = /^62\d{8,13}$/;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export const ROOM_LIMITS = {
  MIN_PRICE_MONTHLY: 1,
  MAX_PRICE_MONTHLY: 6_000_000,
  MAX_SIZE_M2: 10,
  MAX_PHOTO_SIZE_BYTES: 5 * 1024 * 1024,
  MAX_PHOTOS_PER_UPLOAD: 10,
};

export const ROOM_STATUS_OPTIONS = [
  { value: 'available', label: 'Tersedia' },
  { value: 'occupied', label: 'Terisi' },
  { value: 'unconfirmed', label: 'Belum Terkonfirmasi' },
];

export const HOUSE_OPTIONS = [
  { value: 'depan', label: 'Bangunan Depan' },
  { value: 'belakang', label: 'Bangunan Belakang' },
];

export const VERIFICATION_OPTIONS = [
  { value: 'verified', label: 'Terverifikasi (tampil di katalog publik)' },
  { value: 'draft', label: 'Draft (belum tampil di katalog publik)' },
];

/**
 * Mengambil daftar ID fasilitas unik (angka positif) dari objek kamar backend.
 */
export function extractRoomFacilityIds(room) {
  if (!room || !Array.isArray(room.facilities)) return [];
  const ids = room.facilities
    .map((item) => (typeof item === 'object' && item !== null ? Number(item.id) : Number(item)))
    .filter((id) => Number.isInteger(id) && id > 0);
  return [...new Set(ids)];
}

/**
 * Menambah atau menghapus satu ID fasilitas dari daftar ID terpilih.
 */
export function toggleFacilityId(selectedIds, facilityId) {
  const id = Number(facilityId);
  if (!Number.isInteger(id) || id <= 0) return Array.isArray(selectedIds) ? [...selectedIds] : [];
  const current = Array.isArray(selectedIds) ? selectedIds : [];
  return current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
}

/**
 * Validasi dan bangun payload untuk POST/PUT /api/admin/rooms mengikuti skema Zod backend.
 */
export function validateRoomForm(values) {
  const errors = {};

  const code = String(values.code ?? '').trim();
  if (!code) {
    errors.code = 'Kode kamar wajib diisi.';
  } else if (code.length > 20) {
    errors.code = 'Kode kamar maksimal 20 karakter.';
  } else if (!CODE_REGEX.test(code)) {
    errors.code = 'Kode hanya boleh huruf, angka, dan tanda hubung (-).';
  }

  const roomType = String(values.room_type ?? '').trim();
  if (!roomType) {
    errors.room_type = 'Tipe kamar wajib diisi.';
  } else if (roomType.length > 50) {
    errors.room_type = 'Tipe kamar maksimal 50 karakter.';
  }

  const house = values.house;
  if (house !== 'depan' && house !== 'belakang') {
    errors.house = 'Pilih bangunan depan atau belakang.';
  }

  const rawPrice = String(values.price_monthly ?? '').trim();
  const priceNum = Number(rawPrice);
  if (rawPrice === '' || !Number.isFinite(priceNum) || !Number.isInteger(priceNum)) {
    errors.price_monthly = 'Harga per bulan wajib berupa bilangan bulat.';
  } else if (priceNum < ROOM_LIMITS.MIN_PRICE_MONTHLY) {
    errors.price_monthly = 'Harga minimal Rp 1.';
  } else if (priceNum > ROOM_LIMITS.MAX_PRICE_MONTHLY) {
    errors.price_monthly = 'Harga maksimal Rp 6.000.000.';
  }

  const rawSize = String(values.size_m2 ?? '').trim();
  let sizeNum = null;
  if (rawSize !== '') {
    sizeNum = Number(rawSize);
    if (!Number.isFinite(sizeNum) || sizeNum <= 0) {
      errors.size_m2 = 'Ukuran kamar harus lebih dari 0 m².';
    } else if (sizeNum > ROOM_LIMITS.MAX_SIZE_M2) {
      errors.size_m2 = `Ukuran kamar maksimal ${ROOM_LIMITS.MAX_SIZE_M2} m².`;
    }
  }

  const rawDesc = String(values.description ?? '').trim();
  if (rawDesc.length > 2000) {
    errors.description = 'Deskripsi maksimal 2000 karakter.';
  }

  const status = values.status || 'unconfirmed';
  if (!['available', 'occupied', 'unconfirmed'].includes(status)) {
    errors.status = 'Status kamar tidak valid.';
  }

  const verificationStatus = values.verification_status || 'verified';
  if (!['draft', 'verified'].includes(verificationStatus)) {
    errors.verification_status = 'Status verifikasi tidak valid.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors, payload: null };
  }

  const payload = {
    code,
    room_type: roomType,
    house,
    price_monthly: priceNum,
    has_ac: Boolean(values.has_ac),
    size_m2: sizeNum,
    description: rawDesc === '' ? null : rawDesc,
    status,
    verification_status: verificationStatus,
  };

  if (Array.isArray(values.facility_ids)) {
    payload.facility_ids = [...new Set(values.facility_ids.map(Number).filter((n) => Number.isInteger(n) && n > 0))];
  }

  return { valid: true, errors: {}, payload };
}

/**
 * Validasi file foto sebelum dikirim ke POST /api/admin/rooms/:id/photos.
 * Mengembalikan pesan error per file agar semua pelanggaran terlihat jelas.
 */
export function validatePhotoFiles(files) {
  const list = Array.from(files || []);
  if (list.length === 0) {
    const msg = 'Pilih minimal satu file foto.';
    return { valid: false, error: msg, errors: [msg] };
  }

  const errors = [];
  if (list.length > ROOM_LIMITS.MAX_PHOTOS_PER_UPLOAD) {
    errors.push(`Maksimal ${ROOM_LIMITS.MAX_PHOTOS_PER_UPLOAD} foto dalam sekali unggah.`);
  }
  for (const file of list) {
    const name = file?.name || 'tanpa nama';
    if (!ALLOWED_IMAGE_TYPES.has(file?.type)) {
      errors.push(`File "${name}": format harus JPG, PNG, atau WEBP.`);
    }
    if (typeof file?.size === 'number' && file.size > ROOM_LIMITS.MAX_PHOTO_SIZE_BYTES) {
      errors.push(`File "${name}": ukuran melebihi 5 MB.`);
    }
  }

  if (errors.length > 0) {
    return { valid: false, error: errors.join(' '), errors };
  }
  return { valid: true, error: '', errors: [] };
}

/**
 * Validasi dan bangun payload untuk PUT /api/admin/property mengikuti skema Zod backend.
 */
export function validatePropertyForm(values) {
  const errors = {};

  const name = String(values.name ?? '').trim();
  if (!name) {
    errors.name = 'Nama kost wajib diisi.';
  } else if (name.length > 120) {
    errors.name = 'Nama kost maksimal 120 karakter.';
  }

  const address = String(values.address ?? '').trim();
  if (!address) {
    errors.address = 'Alamat lengkap wajib diisi.';
  } else if (address.length > 300) {
    errors.address = 'Alamat maksimal 300 karakter.';
  }

  const rawMapsUrl = String(values.maps_url ?? '').trim();
  let mapsUrl = null;
  if (rawMapsUrl !== '') {
    if (rawMapsUrl.length > 500) {
      errors.maps_url = 'Tautan Google Maps maksimal 500 karakter.';
    } else {
      try {
        const parsed = new URL(rawMapsUrl);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          errors.maps_url = 'Tautan harus diawali http:// atau https://.';
        } else {
          mapsUrl = rawMapsUrl;
        }
      } catch {
        errors.maps_url = 'Format tautan Google Maps tidak valid.';
      }
    }
  }

  const rawLat = String(values.latitude ?? '').trim();
  let latitude = null;
  if (rawLat !== '') {
    const parsedLat = Number(rawLat);
    if (!Number.isFinite(parsedLat) || parsedLat < -90 || parsedLat > 90) {
      errors.latitude = 'Latitude harus berupa angka antara -90 dan 90.';
    } else {
      latitude = parsedLat;
    }
  }

  const rawLng = String(values.longitude ?? '').trim();
  let longitude = null;
  if (rawLng !== '') {
    const parsedLng = Number(rawLng);
    if (!Number.isFinite(parsedLng) || parsedLng < -180 || parsedLng > 180) {
      errors.longitude = 'Longitude harus berupa angka antara -180 dan 180.';
    } else {
      longitude = parsedLng;
    }
  }

  const rawWa = String(values.whatsapp_number ?? '').trim();
  let whatsappNumber = null;
  if (rawWa !== '') {
    if (!WA_REGEX.test(rawWa)) {
      errors.whatsapp_number = 'Gunakan format internasional tanpa tanda +, contoh 6281234567890.';
    } else {
      whatsappNumber = rawWa;
    }
  }

  const rawTemplate = String(values.wa_message_template ?? '').trim();
  if (rawTemplate.length > 500) {
    errors.wa_message_template = 'Template pesan WhatsApp maksimal 500 karakter.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors, payload: null };
  }

  return {
    valid: true,
    errors: {},
    payload: {
      name,
      address,
      maps_url: mapsUrl,
      latitude,
      longitude,
      whatsapp_number: whatsappNumber,
      wa_message_template: rawTemplate === '' ? null : rawTemplate,
    },
  };
}
