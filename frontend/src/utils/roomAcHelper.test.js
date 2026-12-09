import test from 'node:test';
import assert from 'node:assert/strict';
import {
  findAcFacilityId,
  hasAcFacilitySelected,
  mergeLegacyAcFacilityId,
  resolveAutoRoomType,
} from './roomAcHelper.js';

test('resolveAutoRoomType mengisi dan mengganti tipe default tanpa menimpa tipe manual', () => {
  // Kasus kosong
  assert.equal(resolveAutoRoomType('', true), 'Kamar AC');
  assert.equal(resolveAutoRoomType('   ', true), 'Kamar AC');
  assert.equal(resolveAutoRoomType('', false), '');

  // Kasus default
  assert.equal(resolveAutoRoomType('Kamar Non-AC', true), 'Kamar AC');
  assert.equal(resolveAutoRoomType('Kamar AC', false), 'Kamar Non-AC');

  // Kasus tipe manual (tidak boleh tertimpa)
  assert.equal(
    resolveAutoRoomType('Kamar AC + Kamar Mandi Dalam', true),
    'Kamar AC + Kamar Mandi Dalam',
  );
  assert.equal(
    resolveAutoRoomType('Kamar AC + Kamar Mandi Dalam', false),
    'Kamar AC + Kamar Mandi Dalam',
  );
  assert.equal(resolveAutoRoomType('VIP Lantai 2', false), 'VIP Lantai 2');
});

test('findAcFacilityId, hasAcFacilitySelected, dan mergeLegacyAcFacilityId mendeteksi AC berdasarkan nama', () => {
  const facilities = [
    { id: 12, name: 'WiFi' },
    { id: 7, name: ' ac ' },
    { id: 9, name: 'Kasur' },
  ];

  assert.equal(findAcFacilityId(facilities), 7);
  assert.equal(hasAcFacilitySelected([12, 7], facilities), true);
  assert.equal(hasAcFacilitySelected([12, 9], facilities), false);
  assert.deepEqual(mergeLegacyAcFacilityId([12], true, facilities), [12, 7]);
  assert.deepEqual(mergeLegacyAcFacilityId([12, 7], true, facilities), [12, 7]);
  assert.deepEqual(mergeLegacyAcFacilityId([12], false, facilities), [12]);
});
