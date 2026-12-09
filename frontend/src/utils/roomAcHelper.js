export const DEFAULT_AC_ROOM_TYPE = 'Kamar AC';
export const DEFAULT_NON_AC_ROOM_TYPE = 'Kamar Non-AC';

/**
 * Mencari ID fasilitas "AC" berdasarkan nama (tanpa membedakan huruf besar/kecil).
 */
export function findAcFacilityId(facilities) {
  if (!Array.isArray(facilities)) return null;
  const match = facilities.find(
    (item) => typeof item?.name === 'string' && item.name.trim().toLowerCase() === 'ac',
  );
  const id = Number(match?.id);
  return Number.isInteger(id) && id > 0 ? id : null;
}

/**
 * Menentukan apakah fasilitas AC sedang tercentang.
 */
export function hasAcFacilitySelected(facilityIds, facilities) {
  const acId = findAcFacilityId(facilities);
  if (acId === null || !Array.isArray(facilityIds)) return false;
  return facilityIds.includes(acId);
}

/**
 * Untuk data lama pada mode Edit: jika kamar punya has_ac = true tetapi fasilitas AC belum
 * tercatat di room_facilities, sertakan ID fasilitas AC otomatis agar status AC tidak hilang.
 */
export function mergeLegacyAcFacilityId(facilityIds, roomHasAc, facilities) {
  const base = Array.isArray(facilityIds) ? facilityIds : [];
  if (!roomHasAc) return base;
  const acId = findAcFacilityId(facilities);
  if (acId === null || base.includes(acId)) return base;
  return [...base, acId];
}

/**
 * Menentukan nilai otomatis kolom "Tipe Kamar" ketika fasilitas AC dicentang / dihapus.
 * Tidak menimpa tipe yang sudah diketik manual oleh admin.
 */
export function resolveAutoRoomType(currentRoomType, isAcChecked) {
  const raw = typeof currentRoomType === 'string' ? currentRoomType : '';
  const normalized = raw.trim().toLowerCase();

  if (isAcChecked) {
    if (normalized === '' || normalized === DEFAULT_NON_AC_ROOM_TYPE.toLowerCase()) {
      return DEFAULT_AC_ROOM_TYPE;
    }
    return raw;
  }

  if (normalized === DEFAULT_AC_ROOM_TYPE.toLowerCase()) {
    return DEFAULT_NON_AC_ROOM_TYPE;
  }
  return raw;
}
