import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Snowflake, Home, ImageOff } from 'lucide-react';
import { getFacilityName } from '../utils/normalizeRoom';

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

export default function RoomCard({ room }) {
  const [imgError, setImgError] = useState(false);
  const statusInfo = STATUS_CONFIG[room.status] || STATUS_CONFIG.unconfirmed;

  const coverPhoto =
    room.cover_photo ||
    room.photos?.find((p) => p.is_cover)?.url ||
    room.photos?.[0]?.url ||
    '';

  const formattedPrice = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(room.price_monthly);

  return (
    <Link
      to={`/kamar/${room.code}`}
      className="group block bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-all"
    >
      {/* Foto Sampul + Fallback UI */}
      <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
        {coverPhoto && !imgError ? (
          <img
            src={coverPhoto}
            alt={`Kamar ${room.code} - ${room.room_type}`}
            onError={() => setImgError(true)}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 p-4">
            <ImageOff className="w-8 h-8 mb-1" />
            <span className="text-xs">Foto belum tersedia</span>
          </div>
        )}

        {/* Badge Status */}
        <span
          className={`absolute top-3 left-3 text-xs font-semibold px-2.5 py-1 rounded-full border ${statusInfo.badgeClass}`}
        >
          {statusInfo.label}
        </span>

        {/* Kode Kamar */}
        <span className="absolute top-3 right-3 bg-slate-900/75 text-white text-xs font-bold px-2.5 py-1 rounded-lg backdrop-blur-xs">
          {room.code}
        </span>
      </div>

      {/* Informasi Kamar */}
      <div className="p-4">
        <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
          <span className="inline-flex items-center gap-1 capitalize">
            <Home className="w-3.5 h-3.5" /> Bangunan {room.house}
          </span>
          {room.has_ac && (
            <span className="inline-flex items-center gap-1 text-sky-700 bg-sky-50 px-2 py-0.5 rounded-md font-medium">
              <Snowflake className="w-3 h-3" /> AC
            </span>
          )}
        </div>

        <h2 className="font-bold text-slate-900 text-base line-clamp-1 group-hover:text-sky-700 transition-colors">
          {room.room_type}
        </h2>

        <p className="mt-2 text-lg font-extrabold text-sky-700">
          {formattedPrice}
          <span className="text-xs font-normal text-slate-500"> / bulan</span>
        </p>

        {/* Preview Fasilitas */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {room.facilities?.slice(0, 3).map((item, idx) => {
            const label = getFacilityName(item);
            if (!label) return null;
            return (
              <span
                key={item?.id ?? idx}
                className="text-[11px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md"
              >
                {label}
              </span>
            );
          })}
          {room.facilities?.length > 3 && (
            <span className="text-[11px] text-slate-400 px-1 py-0.5">
              +{room.facilities.length - 3} lainnya
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}