import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  AlertCircle,
  RotateCcw,
  Snowflake,
  ImageOff,
  Search,
} from 'lucide-react';
import { getAdminRooms, getAdminFacilities, updateRoomStatus, deleteAdminRoom } from '../api/admin';
import { getAdminErrorMessage } from '../utils/adminError';
import { ROOM_STATUS_OPTIONS } from '../utils/adminValidation';
import RoomFormModal from '../components/RoomFormModal';

const STATUS_SELECT_STYLE = {
  available: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  occupied: 'bg-rose-50 text-rose-800 border-rose-200',
  unconfirmed: 'bg-amber-50 text-amber-800 border-amber-200',
};

function formatRupiah(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount ?? 0);
}

export default function AdminRoomsPage() {
  const [rooms, setRooms] = useState([]);
  const [facilities, setFacilities] = useState([]);
  const [facilitiesLoading, setFacilitiesLoading] = useState(true);
  const [facilitiesError, setFacilitiesError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [updatingStatusId, setUpdatingStatusId] = useState(null);
  const [modalState, setModalState] = useState(null); // { mode: 'create' | 'edit', room: Room | null, initialPhotoError?: string }
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadRooms = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
      setError('');
    }
    try {
      const data = await getAdminRooms();
      setRooms(data);
      setError('');
      return data;
    } catch (err) {
      if (err?.status === 401) return null;
      const message = getAdminErrorMessage(err, 'Gagal memuat daftar kamar.');
      if (silent) {
        setActionError(message);
      } else {
        setError(message);
      }
      return null;
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function initRooms() {
      try {
        const data = await getAdminRooms();
        if (active) {
          setRooms(data);
          setError('');
        }
      } catch (err) {
        if (active && err?.status !== 401) {
          setError(getAdminErrorMessage(err, 'Gagal memuat daftar kamar.'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    async function initFacilities() {
      try {
        const data = await getAdminFacilities();
        if (active) {
          setFacilities(data);
          setFacilitiesError('');
        }
      } catch (err) {
        if (active && err?.status !== 401) {
          setFacilitiesError(getAdminErrorMessage(err, 'Gagal memuat fasilitas.'));
        }
      } finally {
        if (active) {
          setFacilitiesLoading(false);
        }
      }
    }

    initRooms();
    initFacilities();
    return () => {
      active = false;
    };
  }, []);

  const filteredRooms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rooms.filter((room) => {
      if (statusFilter && room.status !== statusFilter) return false;
      if (!q) return true;
      return (
        room.code.toLowerCase().includes(q) ||
        room.room_type.toLowerCase().includes(q) ||
        room.house.toLowerCase().includes(q)
      );
    });
  }, [rooms, searchQuery, statusFilter]);

  async function handleStatusChange(room, nextStatus) {
    if (nextStatus === room.status) return;
    setActionError('');
    setNotice('');
    setUpdatingStatusId(room.id);
    try {
      await updateRoomStatus(room.id, nextStatus);
      await loadRooms({ silent: true });
      const label = ROOM_STATUS_OPTIONS.find((o) => o.value === nextStatus)?.label || nextStatus;
      setNotice(`Status kamar ${room.code} diubah menjadi ${label}.`);
    } catch (err) {
      if (err?.status === 401) return;
      if (err?.status === 404) {
        setActionError(`Kamar ${room.code} tidak ditemukan atau sudah dihapus. Daftar kamar dimuat ulang.`);
        await loadRooms({ silent: true });
      } else {
        setActionError(getAdminErrorMessage(err, `Gagal mengubah status kamar ${room.code}.`));
      }
    } finally {
      setUpdatingStatusId(null);
    }
  }

  async function handleFormSaved(savedRoom, mode, uploadedPhotoCount = 0) {
    setActionError('');
    await loadRooms({ silent: true });
    setModalState(null);
    if (mode === 'create') {
      const photoNote = uploadedPhotoCount > 0 ? ` beserta ${uploadedPhotoCount} foto` : '';
      setNotice(`Kamar ${savedRoom?.code ?? ''}${photoNote} berhasil ditambahkan.`);
    } else {
      setNotice(`Perubahan kamar ${savedRoom?.code ?? ''} berhasil disimpan.`);
    }
  }

  async function handleCreatePhotoError(savedRoom, errorMessage) {
    setActionError('');
    setNotice('');
    setModalState({ mode: 'edit', room: savedRoom, initialPhotoError: errorMessage });
    const refreshed = await loadRooms({ silent: true });
    if (refreshed && savedRoom?.id) {
      const freshRoom = refreshed.find((r) => r.id === savedRoom.id);
      if (freshRoom) {
        setModalState({ mode: 'edit', room: freshRoom, initialPhotoError: errorMessage });
      }
    }
  }

  async function handleRoomPhotosUpdated(updatedRoom) {
    setModalState((prev) => (prev && prev.mode === 'edit' ? { ...prev, room: updatedRoom } : prev));
    const refreshed = await loadRooms({ silent: true });
    if (refreshed && updatedRoom?.id) {
      const freshRoom = refreshed.find((r) => r.id === updatedRoom.id);
      if (freshRoom) {
        setModalState((prev) => (prev && prev.mode === 'edit' ? { ...prev, room: freshRoom } : prev));
      }
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setActionError('');
    setNotice('');
    setDeleting(true);
    try {
      await deleteAdminRoom(deleteTarget.id);
      const deletedCode = deleteTarget.code;
      setDeleteTarget(null);
      await loadRooms({ silent: true });
      setNotice(`Kamar ${deletedCode} berhasil dihapus.`);
    } catch (err) {
      if (err?.status === 401) return;
      if (err?.status === 404) {
        const deletedCode = deleteTarget.code;
        setDeleteTarget(null);
        setActionError(`Kamar ${deletedCode} sudah tidak ada atau sebelumnya sudah dihapus. Daftar kamar dimuat ulang.`);
        await loadRooms({ silent: true });
      } else {
        setActionError(getAdminErrorMessage(err, `Gagal menghapus kamar ${deleteTarget.code}.`));
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <main className="max-w-5xl mx-auto px-4 py-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Kelola Data Kamar</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Tambah, ubah status, edit informasi, unggah foto, atau hapus kamar kost.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setActionError('');
            setNotice('');
            setModalState({ mode: 'create', room: null });
          }}
          className="inline-flex items-center gap-1.5 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500/40 cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Tambah Kamar</span>
        </button>
      </div>

      {notice && (
        <div
          role="status"
          className="mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm text-emerald-800"
        >
          {notice}
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs sm:text-sm text-rose-700"
        >
          {actionError}
        </div>
      )}

      {/* Filter & Pencarian */}
      {!loading && !error && rooms.length > 0 && (
        <div className="mt-4 bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <label htmlFor="admin-room-search" className="sr-only">
              Cari kode atau tipe kamar
            </label>
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="admin-room-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kode kamar, tipe, atau bangunan..."
              className="w-full text-sm bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
            />
          </div>

          <div className="sm:w-52">
            <label htmlFor="admin-room-status-filter" className="sr-only">
              Filter status kamar
            </label>
            <select
              id="admin-room-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
            >
              <option value="">Semua Status ({rooms.length})</option>
              {ROOM_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Konten Utama */}
      {loading ? (
        <div className="mt-5 bg-white rounded-2xl border border-slate-200 p-10 flex flex-col items-center justify-center text-slate-500">
          <Loader2 className="w-7 h-7 animate-spin text-sky-600 mb-2" aria-hidden="true" />
          <p className="text-sm font-medium">Memuat data kamar...</p>
        </div>
      ) : error ? (
        <div className="mt-5 bg-white rounded-2xl border border-rose-200 p-8 text-center">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-2" aria-hidden="true" />
          <p role="alert" className="font-semibold text-slate-800">
            {error}
          </p>
          <button
            type="button"
            onClick={() => loadRooms()}
            className="mt-4 inline-flex items-center gap-1.5 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Coba Lagi</span>
          </button>
        </div>
      ) : filteredRooms.length === 0 ? (
        <div className="mt-5 bg-white rounded-2xl border border-slate-200 p-8 text-center">
          <p className="font-semibold text-slate-700">
            {rooms.length === 0
              ? 'Belum ada data kamar.'
              : 'Tidak ada kamar yang cocok dengan pencarian atau filter.'}
          </p>
          {rooms.length === 0 && (
            <p className="text-xs text-slate-500 mt-1">
              Klik tombol &quot;Tambah Kamar&quot; untuk menambahkan kamar pertama.
            </p>
          )}
        </div>
      ) : (
        <div className="mt-4 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Kamar</th>
                  <th className="py-3 px-4">Tipe &amp; Detail</th>
                  <th className="py-3 px-4">Harga / Bulan</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredRooms.map((room) => {
                  const coverUrl =
                    room.photos?.find((p) => p.is_cover)?.url || room.photos?.[0]?.url || '';
                  const isUpdating = updatingStatusId === room.id;
                  const statusClass =
                    STATUS_SELECT_STYLE[room.status] || STATUS_SELECT_STYLE.unconfirmed;

                  return (
                    <tr key={room.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 align-middle">
                        <div className="flex items-center gap-3">
                          <div className="w-14 h-10 shrink-0 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center text-slate-400">
                            {coverUrl ? (
                              <img
                                src={coverUrl}
                                alt={`Sampul kamar ${room.code}`}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <ImageOff className="w-4 h-4" aria-hidden="true" />
                            )}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900">{room.code}</p>
                            <p className="text-[11px] text-slate-500">
                              {room.photos?.length || 0} foto
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4 align-middle">
                        <p className="font-semibold text-slate-800">{room.room_type}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className="capitalize text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                            Bangunan {room.house}
                          </span>
                          {room.has_ac && (
                            <span className="inline-flex items-center gap-0.5 text-sky-700 bg-sky-50 px-2 py-0.5 rounded-md font-medium">
                              <Snowflake className="w-3 h-3" aria-hidden="true" />
                              AC
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded-md font-medium ${
                              room.verification_status === 'verified'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {room.verification_status === 'verified' ? 'Publik' : 'Draft'}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-4 align-middle whitespace-nowrap font-semibold text-slate-900">
                        {formatRupiah(room.price_monthly)}
                      </td>

                      <td className="py-3 px-4 align-middle">
                        <div className="inline-flex items-center gap-1.5">
                          <label htmlFor={`status-${room.id}`} className="sr-only">
                            Ubah status kamar {room.code}
                          </label>
                          <select
                            id={`status-${room.id}`}
                            value={room.status}
                            disabled={isUpdating}
                            onChange={(e) => handleStatusChange(room, e.target.value)}
                            className={`text-xs font-semibold rounded-lg border px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-sky-500/30 disabled:opacity-60 cursor-pointer ${statusClass}`}
                          >
                            {ROOM_STATUS_OPTIONS.map((opt) => (
                              <option
                                key={opt.value}
                                value={opt.value}
                                className="bg-white text-slate-900"
                              >
                                {opt.label}
                              </option>
                            ))}
                          </select>
                          {isUpdating && (
                            <Loader2
                              className="w-3.5 h-3.5 animate-spin text-sky-600"
                              aria-label="Menyimpan status"
                            />
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4 align-middle text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setActionError('');
                              setNotice('');
                              setModalState({ mode: 'edit', room });
                            }}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 px-2.5 py-1.5 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500/30 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setActionError('');
                              setDeleteTarget(room);
                            }}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 bg-white hover:bg-rose-50 border border-rose-200 px-2.5 py-1.5 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-rose-500/30 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Tambah / Edit Kamar */}
      {modalState && (
        <RoomFormModal
          key={modalState.mode === 'edit' ? `edit-${modalState.room?.id}` : 'create'}
          mode={modalState.mode}
          room={modalState.room}
          facilities={facilities}
          facilitiesLoading={facilitiesLoading}
          facilitiesError={facilitiesError}
          initialPhotoError={modalState.initialPhotoError || ''}
          onClose={() => setModalState(null)}
          onSaved={handleFormSaved}
          onRoomUpdated={handleRoomPhotosUpdated}
          onRoomNotFound={() => loadRooms({ silent: true })}
          onCreatePhotoError={handleCreatePhotoError}
        />
      )}

      {/* Dialog Konfirmasi Hapus Kamar */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-room-title"
        >
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-5 shadow-xl">
            <h2 id="delete-room-title" className="text-base font-bold text-slate-900">
              Hapus Kamar {deleteTarget.code}?
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Data kamar <strong>{deleteTarget.code}</strong> ({deleteTarget.room_type}) beserta seluruh
              fotonya akan dihapus secara permanen.
            </p>
            {actionError && (
              <p
                role="alert"
                className="mt-3 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700"
              >
                {actionError}
              </p>
            )}
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="text-sm font-semibold text-slate-700 hover:bg-slate-100 border border-slate-200 px-4 py-2 rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500/30 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="inline-flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-rose-500/40 cursor-pointer"
              >
                {deleting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                <span>{deleting ? 'Menghapus...' : 'Hapus Kamar'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
