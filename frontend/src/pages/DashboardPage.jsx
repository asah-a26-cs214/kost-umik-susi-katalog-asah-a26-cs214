import { summarizeRooms } from '../utils/summarizeRooms';

// shortcut: data sengaja kosong, ambil dari API admin setelah kontraknya disepakati (beserta status loading dan gagal)
const rooms = [];

const CARDS = [
  { key: 'total', label: 'Total Kamar Aktif', color: 'text-slate-900' },
  { key: 'available', label: 'Tersedia', color: 'text-emerald-700' },
  { key: 'occupied', label: 'Terisi', color: 'text-rose-700' },
  { key: 'unconfirmed', label: 'Belum Terkonfirmasi', color: 'text-amber-700' },
];

export default function DashboardPage() {
  const summary = summarizeRooms(rooms);
  const updatedAt = summary.updatedAt
    ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(summary.updatedAt))
    : '-';

  return (
    <main className="max-w-3xl mx-auto px-4 py-6">
      <h1 className="text-xl font-bold text-slate-900">Dashboard Ringkasan</h1>
      <p className="text-sm text-slate-500">Terakhir diperbarui: {updatedAt}</p>

      {summary.total === 0 && (
        <p className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
          Belum ada data kamar.
        </p>
      )}

      <dl className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
        {CARDS.map(({ key, label, color }) => (
          <div key={key} className="bg-white rounded-2xl border border-slate-200 p-4">
            <dt className="text-xs text-slate-500">{label}</dt>
            <dd className={`mt-1 text-3xl font-extrabold ${color}`}>{summary[key]}</dd>
          </div>
        ))}
      </dl>
    </main>
  );
}
