import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveAdminSession } from './adminAuthGuard.js';

test('mengembalikan authenticated saat sesi admin aktif', async () => {
  const admin = { id: 1, email: 'admin@kost.test' };
  const result = await resolveAdminSession(async () => admin);
  assert.deepEqual(result, { status: 'authenticated', admin, error: '' });
});

test('mengembalikan unauthenticated saat getCurrentAdmin mengembalikan null', async () => {
  const result = await resolveAdminSession(async () => null);
  assert.deepEqual(result, { status: 'unauthenticated', admin: null, error: '' });
});

test('mengembalikan unauthenticated saat server menolak dengan status 401', async () => {
  const result = await resolveAdminSession(async () => {
    const err = new Error('Belum login');
    err.status = 401;
    throw err;
  });
  assert.deepEqual(result, { status: 'unauthenticated', admin: null, error: '' });
});

test('mengembalikan error saat terjadi gangguan jaringan atau server 500', async () => {
  const result = await resolveAdminSession(async () => {
    const err = new Error('Kesalahan internal server');
    err.status = 500;
    throw err;
  });
  assert.equal(result.status, 'error');
  assert.equal(result.admin, null);
  assert.equal(result.error, 'Server tidak dapat dihubungi. Coba lagi.');
});
