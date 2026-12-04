import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeRoom, getFacilityName, filterRooms } from './normalizeRoom.js';

test('normalizeRoom mengubah format respons backend (facilities objek & tanpa cover_photo)', () => {
  const backendRoom = {
    id: 10,
    code: 'D-01',
    room_type: 'Kamar AC',
    house: 'depan',
    price_monthly: 850000,
    has_ac: true,
    status: 'available',
    facilities: [
      { id: 1, name: 'AC', icon: 'snowflake' },
      { id: 2, name: 'WiFi', icon: 'wifi' },
    ],
    photos: [
      { id: 2, url: 'http://localhost:3000/uploads/b.jpg', is_cover: false, sort_order: 2 },
      { id: 1, url: 'http://localhost:3000/uploads/a.jpg', is_cover: true, sort_order: 1 },
    ],
    whatsapp_url: 'https://wa.me/6281234567890?text=Halo',
  };

  const normalized = normalizeRoom(backendRoom);
  assert.equal(normalized.cover_photo, 'http://localhost:3000/uploads/a.jpg');
  assert.deepEqual(
    normalized.facilities.map((f) => f.name),
    ['AC', 'WiFi'],
  );
  assert.equal(normalized.photos[0].id, 1);
  assert.equal(normalized.whatsapp_url, 'https://wa.me/6281234567890?text=Halo');
});

test('normalizeRoom mempertahankan kompatibilitas format dummy (facilities string[])', () => {
  const dummyRoom = {
    id: 1,
    code: 'B-02',
    room_type: 'Standar',
    price_monthly: 600000,
    has_ac: false,
    status: 'unconfirmed',
    cover_photo: '',
    photos: [],
    facilities: ['Kasur', 'Lemari'],
  };

  const normalized = normalizeRoom(dummyRoom);
  assert.equal(normalized.cover_photo, '');
  assert.deepEqual(
    normalized.facilities.map((f) => f.name),
    ['Kasur', 'Lemari'],
  );
});

test('getFacilityName aman untuk string maupun objek', () => {
  assert.equal(getFacilityName('WiFi'), 'WiFi');
  assert.equal(getFacilityName({ id: 1, name: 'Kamar mandi dalam', icon: 'bath' }), 'Kamar mandi dalam');
  assert.equal(getFacilityName(null), '');
});

test('filterRooms menyaring berdasarkan status, ac, dan rentang harga', () => {
  const rooms = [
    { code: 'D-01', status: 'available', has_ac: true, price_monthly: 850000 },
    { code: 'B-01', status: 'available', has_ac: false, price_monthly: 600000 },
    { code: 'D-02', status: 'occupied', has_ac: true, price_monthly: 900000 },
  ];

  assert.deepEqual(
    filterRooms(rooms, { status: 'available', ac: 'true' }).map((r) => r.code),
    ['D-01'],
  );
  assert.deepEqual(
    filterRooms(rooms, { min_price: 600000, max_price: 850000 }).map((r) => r.code),
    ['D-01', 'B-01'],
  );
  assert.deepEqual(
    filterRooms(rooms, { ac: 'false' }).map((r) => r.code),
    ['B-01'],
  );
});
