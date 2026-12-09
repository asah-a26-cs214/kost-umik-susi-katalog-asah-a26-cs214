export const ADMIN_ERROR_MESSAGES = {
  NETWORK_OR_SERVER: 'Server tidak dapat dihubungi. Coba lagi.',
  SESSION_EXPIRED: 'Sesi berakhir, silakan login lagi',
  DUPLICATE_CODE: 'Kode kamar sudah digunakan',
  NOT_FOUND: 'Data tidak ditemukan atau sudah dihapus.',
  GENERIC: 'Terjadi kesalahan. Silakan coba lagi.',
};

/**
 * Membentuk objek Error terstandar dari respons HTTP non-2xx backend admin.
 */
export function createAdminApiError(status, json = null) {
  let message;

  if (status === 401) {
    message = ADMIN_ERROR_MESSAGES.SESSION_EXPIRED;
  } else if (status >= 500) {
    message = ADMIN_ERROR_MESSAGES.NETWORK_OR_SERVER;
  } else if (status === 409) {
    message = json?.error || ADMIN_ERROR_MESSAGES.DUPLICATE_CODE;
  } else if (status === 404) {
    message = json?.error || ADMIN_ERROR_MESSAGES.NOT_FOUND;
  } else if (Array.isArray(json?.details) && json.details.length > 0) {
    const detailText = json.details
      .map((item) => (item.field ? `${item.field}: ${item.message}` : item.message))
      .join('; ');
    message = json?.error ? `${json.error} (${detailText})` : detailText;
  } else {
    message = json?.error || `Permintaan gagal (${status}). Silakan coba lagi.`;
  }

  const err = new Error(message);
  err.status = status;
  err.details = Array.isArray(json?.details) ? json.details : null;
  err.isAdminApiError = true;
  return err;
}

/**
 * Membentuk objek Error saat jaringan gagal / server tidak dapat dijangkau (Failed to fetch).
 */
export function createNetworkError() {
  const err = new Error(ADMIN_ERROR_MESSAGES.NETWORK_OR_SERVER);
  err.status = 0;
  err.details = null;
  err.isNetworkError = true;
  return err;
}

/**
 * Mengambil pesan error yang aman ditampilkan ke pengguna dari error apa pun.
 */
export function getAdminErrorMessage(err, fallback = ADMIN_ERROR_MESSAGES.GENERIC) {
  if (!err) return fallback;
  if (err.isNetworkError || err.name === 'TypeError' || /failed to fetch/i.test(err.message || '')) {
    return ADMIN_ERROR_MESSAGES.NETWORK_OR_SERVER;
  }
  if (err.status === 401) {
    return ADMIN_ERROR_MESSAGES.SESSION_EXPIRED;
  }
  if (typeof err.status === 'number' && err.status >= 500) {
    return ADMIN_ERROR_MESSAGES.NETWORK_OR_SERVER;
  }
  return err.message || fallback;
}

/**
 * Memetakan error validasi 400/422 dan konflik 409/kode duplikat ke field form terkait.
 */
export function extractApiFieldErrors(err, allowedFields = null) {
  const fieldErrors = {};
  const unmappedMessages = [];
  const allowSet = Array.isArray(allowedFields) ? new Set(allowedFields) : null;

  if (Array.isArray(err?.details)) {
    for (const item of err.details) {
      const field = typeof item?.field === 'string' ? item.field.trim() : '';
      const msg = typeof item?.message === 'string' ? item.message.trim() : '';
      if (!msg) continue;
      if (field && (!allowSet || allowSet.has(field))) {
        if (!fieldErrors[field]) fieldErrors[field] = msg;
      } else {
        unmappedMessages.push(field ? `${field}: ${msg}` : msg);
      }
    }
  }

  const isDuplicateCode =
    err?.status === 409 || /kode kamar sudah digunakan/i.test(err?.message || '');
  if (isDuplicateCode && (!allowSet || allowSet.has('code'))) {
    fieldErrors.code = ADMIN_ERROR_MESSAGES.DUPLICATE_CODE;
  }

  let summaryError = '';
  if (unmappedMessages.length > 0) {
    summaryError = unmappedMessages.join('; ');
  } else if (Object.keys(fieldErrors).length === 0) {
    summaryError = getAdminErrorMessage(err);
  }

  return { fieldErrors, summaryError };
}
