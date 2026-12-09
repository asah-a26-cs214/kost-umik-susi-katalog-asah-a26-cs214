import { getAdminErrorMessage } from './adminError.js';

/**
 * Menentukan status akses rute admin berdasarkan hasil pengecekan sesi.
 * Dipisahkan agar mudah diuji dengan node --test tanpa DOM.
 */
export async function resolveAdminSession(fetchCurrentAdmin) {
  try {
    const admin = await fetchCurrentAdmin();
    if (!admin) {
      return { status: 'unauthenticated', admin: null, error: '' };
    }
    return { status: 'authenticated', admin, error: '' };
  } catch (err) {
    if (err?.status === 401) {
      return { status: 'unauthenticated', admin: null, error: '' };
    }
    return {
      status: 'error',
      admin: null,
      error: getAdminErrorMessage(err, 'Server tidak dapat dihubungi. Coba lagi.'),
    };
  }
}
