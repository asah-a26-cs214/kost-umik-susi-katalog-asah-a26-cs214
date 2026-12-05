import { useState, useEffect } from 'react';
import {
  MapPin,
  Building2,
  QrCode,
  Loader2,
  AlertCircle,
  SlidersHorizontal,
  RotateCcw,
} from 'lucide-react';
import { getRooms, getPropertySettings } from '../services/api';
import RoomCard from '../components/RoomCard';
import ShareQRModal from '../components/ShareQRModal';
import LocationSection from '../components/LocationSection';

const INITIAL_FILTERS = {
  status: '',
  ac: '',
  max_price: '',
};

export default function CatalogPage() {
  const [rooms, setRooms] = useState([]);
  const [property, setProperty] = useState(undefined);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [reloadToken, setReloadToken] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showShare, setShowShare] = useState(false);

  const hasActiveFilters = Boolean(filters.status || filters.ac || filters.max_price);

  const updateFilter = (key, value) => {
    setLoading(true);
    setError('');
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const resetFilters = () => {
    setLoading(true);
    setError('');
    setFilters(INITIAL_FILTERS);
  };

  const handleRetry = () => {
    setLoading(true);
    setError('');
    setReloadToken((prev) => prev + 1);
  };

  useEffect(() => {
    let active = true;

    getPropertySettings()
      .then((data) => {
        if (active) setProperty(data);
      })
      .catch(() => {
        if (active) setProperty(null);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function fetchRooms() {
      try {
        const data = await getRooms(filters);
        if (active) {
          setRooms(Array.isArray(data) ? data : []);
          setError('');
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

    fetchRooms();
    return () => {
      active = false;
    };
  }, [filters, reloadToken]);

  const availableCount = rooms.filter((r) => r.status === 'available').length;
  const propertyName = property?.name || 'Kost Umik Susi';

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      {/* Header / Banner Ringkas */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 shrink-0 rounded-xl bg-sky-600 text-white flex items-center justify-center font-bold">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-bold text-slate-900 text-base leading-tight truncate">
                {propertyName}
              </h1>
              <p className="text-xs text-slate-500 flex items-center gap-1 truncate">
                <MapPin className="w-3 h-3 text-sky-600 shrink-0" />
                <span className="truncate">Area Kampus UPN Surabaya</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!loading && !error && (
              <span className="hidden sm:inline-block text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full">
                {availableCount} Kamar Tersedia
              </span>
            )}
            <button
              type="button"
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

        {/* Filter Katalog */}
        <section
          aria-label="Filter daftar kamar"
          className="mb-5 bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-4"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <SlidersHorizontal className="w-3.5 h-3.5 text-sky-600" />
              <span>Filter Kamar</span>
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-800"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <label className="block">
              <span className="sr-only">Status Ketersediaan</span>
              <select
                value={filters.status}
                onChange={(e) => updateFilter('status', e.target.value)}
                className="w-full text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
              >
                <option value="">Semua Status</option>
                <option value="available">Tersedia</option>
                <option value="occupied">Terisi</option>
                <option value="unconfirmed">Belum Terkonfirmasi</option>
              </select>
            </label>

            <label className="block">
              <span className="sr-only">Fasilitas AC</span>
              <select
                value={filters.ac}
                onChange={(e) => updateFilter('ac', e.target.value)}
                className="w-full text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
              >
                <option value="">Semua Tipe (AC & Non-AC)</option>
                <option value="true">Dengan AC</option>
                <option value="false">Non-AC</option>
              </select>
            </label>

            <label className="block">
              <span className="sr-only">Harga Maksimal per Bulan</span>
              <select
                value={filters.max_price}
                onChange={(e) => updateFilter('max_price', e.target.value)}
                className="w-full text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
              >
                <option value="">Semua Harga</option>
                <option value="600000">Maks. Rp 600.000 / bln</option>
                <option value="750000">Maks. Rp 750.000 / bln</option>
                <option value="850000">Maks. Rp 850.000 / bln</option>
                <option value="1000000">Maks. Rp 1.000.000 / bln</option>
              </select>
            </label>
          </div>
        </section>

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
              type="button"
              onClick={handleRetry}
              className="mt-4 inline-flex items-center justify-center bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-colors"
            >
              Coba Lagi
            </button>
          </div>
        ) : rooms.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
            <p className="font-semibold text-slate-700">
              {hasActiveFilters
                ? 'Tidak ada kamar yang sesuai dengan filter'
                : 'Belum ada data kamar yang ditampilkan'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {hasActiveFilters
                ? 'Coba ubah atau reset pilihan filter untuk melihat kamar lainnya.'
                : 'Silakan hubungi pengelola untuk informasi ketersediaan kamar terbaru.'}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 inline-flex items-center justify-center gap-1.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold px-4 py-2 rounded-xl transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Tampilkan Semua Kamar
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {rooms.map((room) => (
              <RoomCard key={room.id} room={room} />
            ))}
          </div>
        )}

        <div className="mt-6">
          <LocationSection property={property} />
        </div>
      </main>

      <ShareQRModal
        isOpen={showShare}
        onClose={() => setShowShare(false)}
        title={`Katalog ${propertyName}`}
        path="/"
      />
    </div>
  );
}
