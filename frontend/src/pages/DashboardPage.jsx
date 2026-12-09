import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, AlertCircle, ArrowRight, RotateCcw, BedDouble, Info } from 'lucide-react';
import { getAdminSummary } from '../api/admin';
import { getAdminErrorMessage } from '../utils/adminError';

const CARDS = [
  { key: 'total_active', label: 'Total Kamar Aktif', color: 'text-slate-900' },
  { key: 'available', label: 'Tersedia', color: 'text-emerald-700' },
  { key: 'occupied', label: 'Terisi', color: 'text-rose-700' },
  { key: 'unconfirmed', label: 'Belum Terkonfirmasi', color: 'text-amber-700' },
];

const CHART_SEGMENTS = [
  { key: 'available', label: 'Tersedia', barClass: 'bg-emerald-500', dotClass: 'bg-emerald-500' },
  { key: 'occupied', label: 'Terisi', barClass: 'bg-rose-500', dotClass: 'bg-rose-500' },
  { key: 'unconfirmed', label: 'Belum Terkonfirmasi', barClass: 'bg-amber-400', dotClass: 'bg-amber-400' },
];

export default function DashboardPage() {
  const [summary, setSummary] = useState(null);
  const [unconfirmedRooms, setUnconfirmedRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadSummary() {
      try {
        const result = await getAdminSummary();
        if (active) {
          setSummary(result.summary);
          setUnconfirmedRooms(result.unconfirmedRooms);
          setError('');
        }
      } catch (err) {
        if (active) {
          setError(getAdminErrorMessage(err, 'Gagal memuat ringkasan kamar.'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadSummary();
    return () => {
      active = false;
    };
  }, [reloadToken]);

  function handleRetry() {
    setLoading(true);
    setError('');
    setReloadToken((prev) => prev + 1);
  }

  const totalActive = summary?.total_active ?? 0;
  const updatedAt = summary?.last_updated
    ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(
        new Date(summary.last_updated),
      )
    : '-';

  return (
    <main className="max-w-5xl mx-auto px-4 py-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Dashboard Ringkasan</h1>
          <p className="text-sm text-slate-500 mt-0.5">Terakhir diperbarui: {updatedAt}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/kamar"
            className="inline-flex items-center gap-1.5 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500/40"
          >
            <BedDouble className="w-4 h-4" aria-hidden="true" />
            <span>Kelola Kamar</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
          <Link
            to="/admin/properti"
            className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-sm font-semibold px-4 py-2 rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500/30"
          >
            <Info className="w-4 h-4" aria-hidden="true" />
            <span>Info Kost</span>
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="mt-5 bg-white rounded-2xl border border-slate-200 p-10 flex flex-col items-center justify-center text-slate-500">
          <Loader2 className="w-7 h-7 animate-spin text-sky-600 mb-2" aria-hidden="true" />
          <p className="text-sm font-medium">Memuat ringkasan kamar...</p>
        </div>
      ) : error ? (
        <div className="mt-5 bg-white rounded-2xl border border-rose-200 p-8 text-center">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-2" aria-hidden="true" />
          <p role="alert" className="font-semibold text-slate-800">
            {error}
          </p>
          <button
            type="button"
            onClick={handleRetry}
            className="mt-4 inline-flex items-center gap-1.5 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500/40 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Coba Lagi</span>
          </button>
        </div>
      ) : (
        <>
          {totalActive === 0 && (
            <p className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
              Belum ada data kamar aktif. Mulai tambahkan kamar melalui halaman{' '}
              <Link to="/admin/kamar" className="font-semibold underline">
                Kelola Kamar
              </Link>
              .
            </p>
          )}

          {/* 4 Kartu Ringkasan */}
          <dl className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {CARDS.map(({ key, label, color }) => (
              <div key={key} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
                <dt className="text-xs text-slate-500">{label}</dt>
                <dd className={`mt-1 text-3xl font-extrabold ${color}`}>{summary?.[key] ?? 0}</dd>
              </div>
            ))}
          </dl>

          {/* Grafik Sederhana Komposisi Status Kamar */}
          {totalActive > 0 && (
            <section
              aria-label="Komposisi status kamar aktif"
              className="mt-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-sm font-bold text-slate-900">Komposisi Status Kamar Aktif</h2>
                <span className="text-xs text-slate-500">{totalActive} kamar aktif</span>
              </div>

              <div
                className="w-full h-4 rounded-full bg-slate-100 overflow-hidden flex"
                role="img"
                aria-label={`Tersedia ${summary.available}, Terisi ${summary.occupied}, Belum Terkonfirmasi ${summary.unconfirmed} dari ${totalActive} kamar aktif`}
              >
                {CHART_SEGMENTS.map(({ key, label, barClass }) => {
                  const count = summary?.[key] ?? 0;
                  if (count <= 0) return null;
                  const pct = (count / totalActive) * 100;
                  return (
                    <div
                      key={key}
                      style={{ width: `${pct}%` }}
                      className={`${barClass} transition-all`}
                      title={`${label}: ${count} kamar (${Math.round(pct)}%)`}
                    />
                  );
                })}
              </div>

              <ul className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {CHART_SEGMENTS.map(({ key, label, dotClass }) => {
                  const count = summary?.[key] ?? 0;
                  const pct = totalActive > 0 ? Math.round((count / totalActive) * 100) : 0;
                  return (
                    <li
                      key={key}
                      className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-100 px-3 py-2 text-xs"
                    >
                      <span className="inline-flex items-center gap-2 text-slate-700 font-medium">
                        <span className={`w-2.5 h-2.5 rounded-full ${dotClass}`} aria-hidden="true" />
                        {label}
                      </span>
                      <span className="font-bold text-slate-900">
                        {count} <span className="font-normal text-slate-500">({pct}%)</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {/* Daftar Kamar Belum Terkonfirmasi (jika ada) */}
          {unconfirmedRooms.length > 0 && (
            <section
              aria-label="Kamar perlu konfirmasi status"
              className="mt-5 bg-amber-50 rounded-2xl border border-amber-200 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-amber-900">
                    Kamar Belum Terkonfirmasi ({unconfirmedRooms.length})
                  </h2>
                  <p className="text-xs text-amber-800 mt-0.5">
                    Perbarui status kamar berikut di halaman Kelola Kamar agar informasi ketersediaan akurat.
                  </p>
                </div>
                <Link
                  to="/admin/kamar"
                  className="text-xs font-semibold text-amber-900 hover:text-amber-950 underline"
                >
                  Perbarui sekarang
                </Link>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {unconfirmedRooms.map((item) => (
                  <span
                    key={item.code}
                    className="inline-flex items-center gap-1 text-xs bg-white text-amber-900 border border-amber-200 px-2.5 py-1 rounded-lg font-medium"
                  >
                    <strong>{item.code}</strong>
                    <span className="text-amber-700">· {item.room_type}</span>
                  </span>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </main>
  );
}
