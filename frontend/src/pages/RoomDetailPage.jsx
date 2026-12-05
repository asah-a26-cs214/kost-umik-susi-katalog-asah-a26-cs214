import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Home,
  Snowflake,
  Maximize2,
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  QrCode,
} from 'lucide-react';
import { getRoomByCode, trackRoomEvent } from '../services/api';
import { getFacilityName } from '../utils/normalizeRoom';
import WhatsAppButton from '../components/WhatsAppButton';
import RoomGallery from '../components/RoomGallery';
import ShareQRModal from '../components/ShareQRModal';

const STATUS_CONFIG = {
  available: {
    label: 'Tersedia',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  occupied: {
    label: 'Terisi',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
  },
  unconfirmed: {
    label: 'Belum Terkonfirmasi',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
  },
};

function formatUpdatedAt(value) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export default function RoomDetailPage() {
  const { code } = useParams();
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showShare, setShowShare] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  const handleRetry = () => {
    setLoading(true);
    setError('');
    setReloadToken((prev) => prev + 1);
  };

  useEffect(() => {
    let active = true;

    async function loadRoom() {
      setLoading(true);
      setError('');
      try {
        const data = await getRoomByCode(code);
        if (active) {
          setRoom(data);
          if (data?.code) {
            trackRoomEvent(data.code, 'room_view');
          }
        }
      } catch {
        if (active) {
          setRoom(null);
          setError('Gagal memuat detail kamar. Pastikan koneksi internet stabil lalu coba lagi.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadRoom();
    return () => {
      active = false;
    };
  }, [code, reloadToken]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin text-sky-600 mb-2" />
        <p className="text-sm font-medium">Memuat detail kamar...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-sm w-full bg-white rounded-2xl border border-rose-200 p-6 text-center shadow-sm">
          <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
          <h1 className="text-lg font-bold text-slate-900">Gagal Memuat Data</h1>
          <p className="text-sm text-slate-500 mt-1">{error}</p>
          <div className="mt-5 flex flex-col gap-2">
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center justify-center w-full bg-sky-600 hover:bg-sky-700 text-white font-semibold py-2.5 px-4 rounded-xl transition-colors"
            >
              Coba Lagi
            </button>
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-2 w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-2.5 px-4 rounded-xl transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Kembali ke Katalog
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // FR-02: Kode kamar tidak valid menampilkan pesan error yang jelas
  if (!room) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-sm w-full bg-white rounded-2xl border border-slate-200 p-6 text-center shadow-sm">
          <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
          <h1 className="text-lg font-bold text-slate-900">Kamar Tidak Ditemukan</h1>
          <p className="text-sm text-slate-500 mt-1">
            Kode kamar <span className="font-semibold text-slate-700">{code}</span> tidak terdaftar atau belum tersedia di katalog.
          </p>
          <Link
            to="/"
            className="mt-5 inline-flex items-center justify-center gap-2 w-full bg-sky-600 hover:bg-sky-700 text-white font-semibold py-2.5 px-4 rounded-xl transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Kembali ke Katalog
          </Link>
        </div>
      </div>
    );
  }

  const statusInfo = STATUS_CONFIG[room.status] || STATUS_CONFIG.unconfirmed;

  const formattedPrice = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(room.price_monthly);

  const formattedDate = formatUpdatedAt(room.updated_at);
  const facilities = (room.facilities ?? [])
    .map((facility, idx) => ({
      key: facility?.id ?? idx,
      label: getFacilityName(facility),
    }))
    .filter((item) => item.label);

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      {/* Header Navigasi */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              className="p-2 -ml-2 rounded-xl hover:bg-slate-100 text-slate-700 transition-colors shrink-0"
              aria-label="Kembali ke katalog"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div className="min-w-0">
              <h1 className="font-bold text-slate-900 text-base leading-tight truncate">
                Detail Kamar {room.code}
              </h1>
              <p className="text-xs text-slate-500">Kost Umik Susi</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowShare(true)}
            className="shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 px-3 py-1.5 rounded-xl transition-colors"
          >
            <QrCode className="w-4 h-4" /> Bagikan
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 pt-4 space-y-4">
        {/* Galeri Multi-Foto */}
        <RoomGallery
          key={room.code}
          photos={room.photos}
          fallbackCover={room.cover_photo}
          roomCode={room.code}
          statusInfo={statusInfo}
        />

        {/* Ringkasan Harga & Tipe */}
        <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1.5">
            <span className="bg-slate-900 text-white font-bold px-2 py-0.5 rounded-md">
              {room.code}
            </span>
            <span className="inline-flex items-center gap-1 capitalize">
              <Home className="w-3.5 h-3.5" /> Bangunan {room.house}
            </span>
            {room.size_m2 && (
              <span className="inline-flex items-center gap-1">
                <Maximize2 className="w-3.5 h-3.5" /> {room.size_m2} m²
              </span>
            )}
            {room.has_ac && (
              <span className="inline-flex items-center gap-1 text-sky-700 bg-sky-50 px-2 py-0.5 rounded-md font-medium">
                <Snowflake className="w-3 h-3" /> AC
              </span>
            )}
          </div>

          <h2 className="text-xl font-bold text-slate-900">{room.room_type}</h2>
          <p className="mt-2 text-2xl font-extrabold text-sky-700">
            {formattedPrice}
            <span className="text-sm font-normal text-slate-500"> / bulan</span>
          </p>

          {room.description && (
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              {room.description}
            </p>
          )}

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-1.5 text-xs text-slate-400">
            <Clock className="w-3.5 h-3.5" />
            <span>Terakhir diperbarui: {formattedDate}</span>
          </div>
        </section>

        {/* Daftar Fasilitas */}
        <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
          <h3 className="font-bold text-slate-900 text-base mb-3">Fasilitas Kamar</h3>
          {facilities.length > 0 ? (
            <div className="grid grid-cols-2 gap-2.5">
              {facilities.map((facility) => (
                <div
                  key={facility.key}
                  className="flex items-center gap-2 text-sm text-slate-700 bg-slate-50 px-3 py-2 rounded-xl border border-slate-100"
                >
                  <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0" />
                  <span>{facility.label}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">Informasi fasilitas kamar belum tersedia.</p>
          )}
        </section>
      </main>

      {/* Sticky Bottom Bar CTA WhatsApp */}
      <div className="fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-xs border-t border-slate-200 p-3 z-20">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <div className="hidden sm:block">
            <p className="text-xs text-slate-500">Tertarik dengan kamar {room.code}?</p>
            <p className="text-sm font-bold text-slate-900">{formattedPrice} / bulan</p>
          </div>
          <WhatsAppButton room={room} className="w-full sm:w-auto" />
        </div>
      </div>

      <ShareQRModal
        isOpen={showShare}
        onClose={() => setShowShare(false)}
        title={`Kamar ${room.code}`}
        path={`/kamar/${room.code}`}
      />
    </div>
  );
}
