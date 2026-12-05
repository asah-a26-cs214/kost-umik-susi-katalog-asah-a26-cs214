import { MapPin, ExternalLink } from 'lucide-react';
import propertyDummy from '../data/property.dummy.json';

// Koordinat hanya dipakai jika keduanya berupa angka dalam rentang yang sah.
function hasValidCoords(lat, lng) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
  );
}

export default function LocationSection({ property = propertyDummy }) {
  const { address, latitude, longitude, maps_url: mapsUrl } = property || {};
  const hasCoords = hasValidCoords(latitude, longitude);
  const query = `${latitude},${longitude}`;
  // Utamakan tautan dari pengelola; jika kosong, buat dari koordinat
  const linkUrl =
    mapsUrl ||
    (hasCoords ? `https://www.google.com/maps/search/?api=1&query=${query}` : null);

  return (
    <section
      aria-labelledby="lokasi-heading"
      className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5"
    >
      <h2 id="lokasi-heading" className="font-bold text-slate-900 text-base mb-2">
        Lokasi Kost
      </h2>

      {/* Alamat teks berada di luar peta, jadi tetap tampil jika preview gagal */}
      <p className="flex items-start gap-2 text-sm text-slate-700">
        <MapPin className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
        <span>{address || 'Alamat belum tersedia'}</span>
      </p>

      {hasCoords && (
        <>
          <iframe
            title="Peta lokasi Kost Umik Susi"
            src={`https://maps.google.com/maps?q=${query}&z=17&output=embed`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="mt-3 w-full aspect-[16/10] sm:aspect-[16/7] rounded-xl border border-slate-200 bg-slate-100"
          />
          <p className="mt-2 text-xs text-slate-500">
            Peta tidak muncul? Gunakan tombol di bawah atau alamat di atas.
          </p>
        </>
      )}

      {linkUrl ? (
        <a
          href={linkUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center justify-center gap-2 w-full sm:w-auto bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold py-2.5 px-4 rounded-xl transition-colors"
        >
          <ExternalLink className="w-4 h-4" /> Buka di Google Maps
        </a>
      ) : (
        <p className="mt-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
          Titik peta belum dikonfirmasi pengelola.
        </p>
      )}
    </section>
  );
}