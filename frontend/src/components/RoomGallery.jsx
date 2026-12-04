import { useState } from 'react';
import { ChevronLeft, ChevronRight, ImageOff } from 'lucide-react';

export default function RoomGallery({ photos = [], fallbackCover = '', roomCode, statusInfo }) {
  // Gabungkan daftar photos atau pakai fallbackCover jika photos kosong
  const photoList =
    photos.length > 0
      ? [...photos].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)).map((p) => p.url)
      : fallbackCover
        ? [fallbackCover]
        : [];

  const [activeIndex, setActiveIndex] = useState(0);
  const [failedIndexes, setFailedIndexes] = useState({});

  const hasPhotos = photoList.length > 0;
  const currentUrl = photoList[activeIndex];
  const isCurrentFailed = failedIndexes[activeIndex];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev === 0 ? photoList.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev === photoList.length - 1 ? 0 : prev + 1));
  };

  const markFailed = (idx) => {
    setFailedIndexes((prev) => ({ ...prev, [idx]: true }));
  };

  return (
    <div className="space-y-2.5">
      {/* Foto Utama */}
      <div className="relative aspect-[16/10] bg-slate-200 rounded-2xl overflow-hidden border border-slate-200">
        {hasPhotos && !isCurrentFailed ? (
          <img
            src={currentUrl}
            alt={`Foto ${activeIndex + 1} Kamar ${roomCode}`}
            onError={() => markFailed(activeIndex)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
            <ImageOff className="w-10 h-10 mb-2" />
            <span className="text-sm">Foto kamar belum tersedia</span>
          </div>
        )}

        {/* Badge Status */}
        {statusInfo && (
          <span
            className={`absolute top-3 left-3 text-xs font-semibold px-3 py-1 rounded-full border ${statusInfo.badgeClass}`}
          >
            {statusInfo.label}
          </span>
        )}

        {/* Indikator Jumlah Foto */}
        {photoList.length > 1 && (
          <span className="absolute bottom-3 right-3 bg-slate-900/75 text-white text-xs font-medium px-2.5 py-1 rounded-lg backdrop-blur-xs">
            {activeIndex + 1} / {photoList.length}
          </span>
        )}

        {/* Tombol Navigasi Kiri & Kanan */}
        {photoList.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Foto sebelumnya"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-slate-800 shadow-sm flex items-center justify-center transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Foto berikutnya"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-slate-800 shadow-sm flex items-center justify-center transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {/* Strip Thumbnail */}
      {photoList.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {photoList.map((url, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`relative shrink-0 w-20 aspect-[16/10] rounded-xl overflow-hidden border-2 transition-all ${
                idx === activeIndex
                  ? 'border-sky-600 ring-2 ring-sky-200'
                  : 'border-transparent opacity-70 hover:opacity-100'
              }`}
            >
              {!failedIndexes[idx] ? (
                <img
                  src={url}
                  alt={`Thumbnail ${idx + 1}`}
                  onError={() => markFailed(idx)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-slate-200 flex items-center justify-center text-slate-400">
                  <ImageOff className="w-4 h-4" />
                </div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}