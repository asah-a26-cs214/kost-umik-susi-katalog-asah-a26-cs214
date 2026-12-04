import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeRooms } from './summarizeRooms.js';

const room = (status, extra) => ({ status, is_active: true, verification_status: 'verified', ...extra });

test('data kosong', () => {
  assert.deepEqual(summarizeRooms([]), { total: 0, available: 0, occupied: 0, unconfirmed: 0, updatedAt: null });
});

test('hitungan cocok dengan total kamar aktif', () => {
  const result = summarizeRooms([
    room('available', { updated_at: '2026-11-28T10:00:00Z' }),
    room('occupied', { updated_at: '2026-11-29T10:00:00Z' }),
    room('available', { verification_status: 'draft' }),
    room('status_aneh'),
    room('available', { is_active: false }),
  ]);
  assert.deepEqual(result, { total: 4, available: 1, occupied: 1, unconfirmed: 2, updatedAt: '2026-11-29T10:00:00Z' });
});
