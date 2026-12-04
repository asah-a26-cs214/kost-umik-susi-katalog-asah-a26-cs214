import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Home,
  Snowflake,
  Maximize2,
  Clock,
  CheckCircle2,
  ImageOff,
  AlertCircle,
} from 'lucide-react';
import roomsDummy from '../data/rooms.dummy.json';
import WhatsAppButton from '../components/WhatsAppButton';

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

export default function RoomDetailPage() {
  const { code } = useParams();
  const [imgError, setImgError] = useState(false);

  const room = roomsDummy.find(
    (r) =>
      r.code.toLowerCase() === code?.toLowerCase() &&
      r.is_active &&
      r.verification_status === 'verified'
  );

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

  const formattedDate = new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(room.updated_at));

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      {/* Header Navigasi */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-3">
          <Link
            to="/"
            className="p-2 -ml-2 rounded-xl hover:bg-slate-100 text-slate-700 transition-colors"
            aria-label="Kembali ke katalog"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="font-bold text-slate-900 text-base leading-tight">
              Detail Kamar {room.code}
            </h1>
            <p className="text-xs text-slate-500">Kost Umik Susi</p>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 pt-4 space-y-4">
        {/* Foto Utama */}
        <div className="relative aspect-[16/10] bg-slate-200 rounded-2xl overflow-hidden border border-slate-200">
          {room.cover_photo && !imgError ? (
            <img
              src={room.cover_photo}
              alt={`Kamar ${room.code}`}
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
              <ImageOff className="w-10 h-10 mb-2" />
              <span className="text-sm">Foto kamar belum tersedia</span>
            </div>
          )}

          <span
            className={`absolute top-3 left-3 text-xs font-semibold px-3 py-1 rounded-full border ${statusInfo.badgeClass}`}
          >
            {statusInfo.label}
          </span>
        </div>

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

          <p className="mt-3 text-sm text-slate-600 leading-relaxed">
            {room.description}
          </p>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-1.5 text-xs text-slate-400">
            <Clock className="w-3.5 h-3.5" />
            <span>Terakhir diperbarui: {formattedDate}</span>
          </div>
        </section>

        {/* Daftar Fasilitas */}
        <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
          <h3 className="font-bold text-slate-900 text-base mb-3">Fasilitas Kamar</h3>
          <div className="grid grid-cols-2 gap-2.5">
            {room.facilities?.map((facility, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 text-sm text-slate-700 bg-slate-50 px-3 py-2 rounded-xl border border-slate-100"
              >
                <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0" />
                <span>{facility}</span>
              </div>
            ))}
          </div>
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
    </div>
  );
}