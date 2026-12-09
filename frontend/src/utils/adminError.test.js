import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMIN_ERROR_MESSAGES,
  createAdminApiError,
  createNetworkError,
  extractApiFieldErrors,
  getAdminErrorMessage,
} from './adminError.js';

test('createAdminApiError membentuk pesan standar untuk 401, 404, 409, dan 5xx', () => {
  const err401 = createAdminApiError(401, { error: 'Sesi tidak valid' });
  assert.equal(err401.status, 401);
  assert.equal(err401.message, ADMIN_ERROR_MESSAGES.SESSION_EXPIRED);

  const err500 = createAdminApiError(500, { error: 'Kesalahan internal server' });
  assert.equal(err500.status, 500);
  assert.equal(err500.message, ADMIN_ERROR_MESSAGES.NETWORK_OR_SERVER);

  const err404 = createAdminApiError(404, { error: 'Kamar tidak ditemukan' });
  assert.equal(err404.status, 404);
  assert.equal(err404.message, 'Kamar tidak ditemukan');

  const netErr = createNetworkError();
  assert.equal(getAdminErrorMessage(netErr), ADMIN_ERROR_MESSAGES.NETWORK_OR_SERVER);
  assert.equal(
    getAdminErrorMessage(new TypeError('Failed to fetch')),
    ADMIN_ERROR_MESSAGES.NETWORK_OR_SERVER,
  );
});

test('extractApiFieldErrors memetakan 422 details dan 409/duplikat kode ke field terkait', () => {
  const err422 = createAdminApiError(422, {
    error: 'Validasi gagal',
    details: [
      { field: 'price_monthly', message: 'Harga maksimal Rp 6.000.000' },
      { field: 'size_m2', message: 'Ukuran kamar maksimal 10 m²' },
    ],
  });
  const mapped422 = extractApiFieldErrors(err422, ['code', 'price_monthly', 'size_m2']);
  assert.deepEqual(mapped422.fieldErrors, {
    price_monthly: 'Harga maksimal Rp 6.000.000',
    size_m2: 'Ukuran kamar maksimal 10 m²',
  });
  assert.equal(mapped422.summaryError, '');

  const errDup422 = createAdminApiError(422, { error: 'Kode kamar sudah digunakan' });
  const mappedDup = extractApiFieldErrors(errDup422, ['code', 'price_monthly']);
  assert.equal(mappedDup.fieldErrors.code, 'Kode kamar sudah digunakan');
  assert.equal(mappedDup.summaryError, '');

  const err409 = createAdminApiError(409, {});
  const mapped409 = extractApiFieldErrors(err409, ['code']);
  assert.equal(mapped409.fieldErrors.code, 'Kode kamar sudah digunakan');
});
