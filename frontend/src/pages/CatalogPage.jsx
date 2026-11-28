import { MapPin, Building2 } from 'lucide-react';
import roomsDummy from '../data/rooms.dummy.json';
import RoomCard from '../components/RoomCard';

export default function CatalogPage() {
  // FR-01: Hanya tampilkan kamar aktif yang sudah terverifikasi
  const verifiedRooms = roomsDummy.filter(
    (room) => room.is_active && room.verification_status === 'verified'
  );

  const availableCount = verifiedRooms.filter((r) => r.status === 'available').length;

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      {/* Header / Banner Ringkas */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center font-bold">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-slate-900 text-base leading-tight">
                Kost Umik Susi
              </h1>
              <p className="text-xs text-slate-500 flex items-center gap-1">
                <MapPin className="w-3 h-3 text-sky-600" /> Area Kampus UPN Surabaya
              </p>
            </div>
          </div>

          <span className="text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full">
            {availableCount} Kamar Tersedia
          </span>
        </div>
      </header>

      {/* Banner Info Simulasi */}
      <main className="max-w-5xl mx-auto px-4 pt-5">
        <div className="mb-5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
          <strong>Catatan Pengembangan:</strong> Data dan harga yang tampil saat ini adalah data simulasi sementara menunggu konfirmasi resmi pengelola.
        </div>

        {/* Grid Daftar Kamar */}
        {verifiedRooms.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
            <p className="font-semibold text-slate-700">Belum ada data kamar yang ditampilkan</p>
            <p className="text-xs text-slate-500 mt-1">
              Silakan hubungi pengelola untuk informasi ketersediaan kamar terbaru.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {verifiedRooms.map((room) => (
              <RoomCard key={room.id} room={room} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}