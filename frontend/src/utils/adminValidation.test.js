import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractRoomFacilityIds,
  toggleFacilityId,
  validateRoomForm,
  validatePhotoFiles,
  validatePropertyForm,
} from './adminValidation.js';

const baseValidRoom = {
  code: 'D-05',
  room_type: 'Kamar AC',
  house: 'depan',
  price_monthly: '850000',
  has_ac: true,
  size_m2: '9',
  description: 'Dekat gerbang',
  status: 'available',
  verification_status: 'verified',
};

test('validateRoomForm menerima input valid dan menormalisasi payload', () => {
  const result = validateRoomForm({
    ...baseValidRoom,
    code: ' D-05 ',
    room_type: ' Kamar AC ',
    size_m2: '9.5',
    description: '  Dekat gerbang  ',
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.payload, {
    code: 'D-05',
    room_type: 'Kamar AC',
    house: 'depan',
    price_monthly: 850000,
    has_ac: true,
    size_m2: 9.5,
    description: 'Dekat gerbang',
    status: 'available',
    verification_status: 'verified',
  });
});

test('validateRoomForm memeriksa batas harga (min 1, maks 6.000.000) dan ukuran (lebih dari 0, maks 10 m²)', () => {
  // Tepat di batas bawah & atas: 1, 6000000, dan ukuran 10 harus lolos
  const minValid = validateRoomForm({ ...baseValidRoom, price_monthly: '1', size_m2: '0.5' });
  assert.equal(minValid.valid, true);
  assert.equal(minValid.payload.price_monthly, 1);
  assert.equal(minValid.payload.size_m2, 0.5);

  const maxValid = validateRoomForm({ ...baseValidRoom, price_monthly: '6000000', size_m2: '10' });
  assert.equal(maxValid.valid, true);
  assert.equal(maxValid.payload.price_monthly, 6000000);
  assert.equal(maxValid.payload.size_m2, 10);

  // Ukuran kosong (opsional) lolos sebagai null
  const emptySize = validateRoomForm({ ...baseValidRoom, size_m2: '' });
  assert.equal(emptySize.valid, true);
  assert.equal(emptySize.payload.size_m2, null);

  // Di bawah batas: harga 0, negatif, desimal; ukuran 0 dan negatif
  const priceZero = validateRoomForm({ ...baseValidRoom, price_monthly: '0' });
  assert.equal(priceZero.valid, false);
  assert.match(priceZero.errors.price_monthly, /minimal/i);

  const priceNegative = validateRoomForm({ ...baseValidRoom, price_monthly: '-1000' });
  assert.equal(priceNegative.valid, false);
  assert.match(priceNegative.errors.price_monthly, /minimal/i);

  const priceDecimal = validateRoomForm({ ...baseValidRoom, price_monthly: '850000.5' });
  assert.equal(priceDecimal.valid, false);
  assert.match(priceDecimal.errors.price_monthly, /bulat/i);

  const sizeZero = validateRoomForm({ ...baseValidRoom, size_m2: '0' });
  assert.equal(sizeZero.valid, false);
  assert.match(sizeZero.errors.size_m2, /lebih dari 0/i);

  // Melebihi batas atas: harga 6000001 dan ukuran 11
  const overMax = validateRoomForm({ ...baseValidRoom, price_monthly: '6000001', size_m2: '11' });
  assert.equal(overMax.valid, false);
  assert.match(overMax.errors.price_monthly, /6\.000\.000/);
  assert.match(overMax.errors.size_m2, /10 m²/);
});

test('validateRoomForm menolak kode tidak valid dan bangunan tidak valid', () => {
  const result = validateRoomForm({
    code: 'D 05!',
    room_type: '',
    house: 'samping',
    price_monthly: '-1000',
    size_m2: '0',
  });

  assert.equal(result.valid, false);
  assert.ok(result.errors.code);
  assert.ok(result.errors.room_type);
  assert.ok(result.errors.house);
  assert.ok(result.errors.price_monthly);
  assert.ok(result.errors.size_m2);
});

test('validatePhotoFiles memvalidasi tipe MIME, ukuran 5 MB, dan batas 10 file dengan pesan per file', () => {
  assert.equal(
    validatePhotoFiles([{ name: 'a.jpg', type: 'image/jpeg', size: 1024 }]).valid,
    true,
  );

  const multiInvalid = validatePhotoFiles([
    { name: 'doc.pdf', type: 'application/pdf', size: 1024 },
    { name: 'besar.png', type: 'image/png', size: 6 * 1024 * 1024 },
  ]);
  assert.equal(multiInvalid.valid, false);
  assert.equal(multiInvalid.errors.length, 2);
  assert.match(multiInvalid.errors[0], /doc\.pdf/);
  assert.match(multiInvalid.errors[1], /besar\.png/);

  const eleven = Array.from({ length: 11 }, (_, i) => ({
    name: `${i}.webp`,
    type: 'image/webp',
    size: 100,
  }));
  const tooMany = validatePhotoFiles(eleven);
  assert.equal(tooMany.valid, false);
  assert.match(tooMany.errors[0], /Maksimal 10/);
});

test('validatePropertyForm memvalidasi format WhatsApp, koordinat, dan URL', () => {
  const validRes = validatePropertyForm({
    name: 'Kost Umik Susi',
    address: 'Jl. Rungkut Madya',
    maps_url: 'https://maps.google.com/?q=-7.33,112.78',
    latitude: '-7.3337',
    longitude: '112.7883',
    whatsapp_number: '6281234567890',
    wa_message_template: 'Halo kamar {kode}',
  });
  assert.equal(validRes.valid, true);
  assert.equal(validRes.payload.latitude, -7.3337);
  assert.equal(validRes.payload.longitude, 112.7883);

  const invalidRes = validatePropertyForm({
    name: '',
    address: '',
    maps_url: 'bukan-url',
    latitude: '100',
    longitude: '-200',
    whatsapp_number: '081234567890',
  });
  assert.equal(invalidRes.valid, false);
  assert.ok(invalidRes.errors.name);
  assert.ok(invalidRes.errors.address);
  assert.ok(invalidRes.errors.maps_url);
  assert.ok(invalidRes.errors.latitude);
  assert.ok(invalidRes.errors.longitude);
  assert.ok(invalidRes.errors.whatsapp_number);
});

test('extractRoomFacilityIds dan toggleFacilityId memetakan facility_ids dengan benar', () => {
  assert.deepEqual(
    extractRoomFacilityIds({
      facilities: [
        { id: 3, name: 'WiFi', icon: 'wifi' },
        { id: 1, name: 'AC', icon: 'snowflake' },
        { id: 3, name: 'WiFi', icon: 'wifi' },
        { id: null, name: 'Tidak valid' },
      ],
    }),
    [3, 1],
  );
  assert.deepEqual(extractRoomFacilityIds(null), []);

  assert.deepEqual(toggleFacilityId([1, 3], 5), [1, 3, 5]);
  assert.deepEqual(toggleFacilityId([1, 3, 5], 3), [1, 5]);
});

test('validateRoomForm menyertakan facility_ids angka unik saat dikirim', () => {
  const result = validateRoomForm({
    code: 'B-01',
    room_type: 'Standar',
    house: 'belakang',
    price_monthly: '650000',
    facility_ids: ['1', 3, 1, -2, 'abc'],
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.payload.facility_ids, [1, 3]);
});
