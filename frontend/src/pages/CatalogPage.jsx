import { useState, useEffect } from 'react';
import { MapPin, Building2, QrCode, Loader2, AlertCircle } from 'lucide-react';
import { getRooms } from '../services/api';
import RoomCard from '../components/RoomCard';
import ShareQRModal from '../components/ShareQRModal';
import LocationSection from '../components/LocationSection';

export default function CatalogPage() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showShare, setShowShare] = useState(false);

const handleRetry = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getRooms();
      setRooms(Array.isArray(data) ? data : []);
    } catch {
      setError('Gagal memuat data kamar. Pastikan koneksi internet stabil lalu coba lagi.');
    } finally {
      setLoading(false);
    }
  };

useEffect(() => {
    let active = true;

    async function fetchInitialRooms() {
      try {
        const data = await getRooms();
        if (active) {
          setRooms(Array.isArray(data) ? data : []);
        }
      } catch {
        if (active) {
          setError('Gagal memuat data kamar. Pastikan koneksi internet stabil lalu coba lagi.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchInitialRooms();
    return () => {
      active = false;
    };
  }, []);

  const availableCount = rooms.filter((r) => r.status === 'available').length;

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

          <div className="flex items-center gap-2">
            {!loading && !error && (
              <span className="hidden sm:inline-block text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full">
                {availableCount} Kamar Tersedia
              </span>
            )}
            <button
              onClick={() => setShowShare(true)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 px-3 py-1.5 rounded-xl transition-colors"
            >
              <QrCode className="w-4 h-4" /> Bagikan
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-5">
        {!import.meta.env.VITE_API_BASE_URL && (
          <div className="mb-5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
            <strong>Catatan Pengembangan:</strong> Data dan harga yang tampil saat ini adalah data simulasi sementara menunggu integrasi backend & konfirmasi pengelola.
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 flex flex-col items-center justify-center text-slate-500">
            <Loader2 className="w-7 h-7 animate-spin text-sky-600 mb-2" />
            <p className="text-sm font-medium">Memuat daftar kamar...</p>
          </div>
        ) : error ? (
          <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center">
            <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-2" />
            <p className="font-semibold text-slate-800">{error}</p>
            <button
              onClick={handleRetry}
              className="mt-4 inline-flex items-center justify-center bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-colors"
            >
              Coba Lagi
            </button>
          </div>
        ) : rooms.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
            <p className="font-semibold text-slate-700">Belum ada data kamar yang ditampilkan</p>
            <p className="text-xs text-slate-500 mt-1">
              Silakan hubungi pengelola untuk informasi ketersediaan kamar terbaru.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {rooms.map((room) => (
              <RoomCard key={room.id} room={room} />
            ))}
          </div>
        )}

        <div className="mt-6">
          <LocationSection />
        </div>
      </main>

      <ShareQRModal
        isOpen={showShare}
        onClose={() => setShowShare(false)}
        title="Katalog Kost Umik Susi"
        path="/"
      />
    </div>
  );
}