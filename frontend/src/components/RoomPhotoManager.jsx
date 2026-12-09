import { useEffect, useRef, useState } from 'react';
import {
  ImagePlus,
  Upload,
  Star,
  Trash2,
  ArrowLeft,
  ArrowRight,
  Loader2,
  ImageOff,
  X,
} from 'lucide-react';
import { uploadRoomPhotos, updateRoomPhoto, deleteRoomPhoto } from '../api/admin';
import { getAdminErrorMessage } from '../utils/adminError';
import { ROOM_LIMITS, validatePhotoFiles } from '../utils/adminValidation';

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function RoomPhotoManager({
  room,
  onRoomUpdated,
  onRoomNotFound,
  initialError = '',
}) {
  const sectionRef = useRef(null);
  const fileInputRef = useRef(null);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [busyPhotoId, setBusyPhotoId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [failedImages, setFailedImages] = useState({});
  const [errors, setErrors] = useState(() => (initialError ? [initialError] : []));
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (initialError && sectionRef.current) {
      sectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [initialError]);

  const photos = [...(room.photos || [])].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.id - b.id,
  );
  const isAnyBusy = uploading || busyPhotoId !== null;

  function handleApiError(err, fallback) {
    if (err?.status === 401) return;
    if (err?.status === 404) {
      setErrors([getAdminErrorMessage(err, 'Kamar atau foto tidak ditemukan. Daftar dimuat ulang.')]);
      onRoomNotFound?.();
      return;
    }
    setErrors([getAdminErrorMessage(err, fallback)]);
  }

  function handleFileChange(e) {
    setErrors([]);
    setNotice('');
    const list = Array.from(e.target.files || []);
    setSelectedFiles(list);
    if (list.length > 0) {
      const check = validatePhotoFiles(list);
      if (!check.valid) {
        setErrors(check.errors);
      }
    }
  }

  function handleClearSelection() {
    setSelectedFiles([]);
    setErrors([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  async function handleUpload() {
    if (isAnyBusy) return;
    setErrors([]);
    setNotice('');
    const check = validatePhotoFiles(selectedFiles);
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }

    setUploading(true);
    try {
      const uploaded = await uploadRoomPhotos(room.id, selectedFiles);
      const nextPhotos = [...photos, ...uploaded];
      setSelectedFiles([]);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      setNotice(`${uploaded.length} foto berhasil diunggah.`);
      await onRoomUpdated({ ...room, photos: nextPhotos });
    } catch (err) {
      handleApiError(err, 'Gagal mengunggah foto.');
    } finally {
      setUploading(false);
    }
  }

  async function handleSetCover(photoId) {
    if (isAnyBusy) return;
    setErrors([]);
    setNotice('');
    setBusyPhotoId(photoId);
    try {
      const updatedRoom = await updateRoomPhoto(room.id, photoId, { is_cover: true });
      setNotice('Foto utama berhasil diperbarui.');
      await onRoomUpdated(updatedRoom);
    } catch (err) {
      handleApiError(err, 'Gagal mengatur foto utama.');
    } finally {
      setBusyPhotoId(null);
    }
  }

  async function handleMove(index, direction) {
    if (isAnyBusy) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= photos.length) return;

    const current = photos[index];
    const neighbor = photos[targetIndex];
    const currentOrder = Number.isInteger(current.sort_order) ? current.sort_order : index;
    const neighborOrder = Number.isInteger(neighbor.sort_order) ? neighbor.sort_order : targetIndex;

    const nextCurrentOrder = currentOrder === neighborOrder ? targetIndex : neighborOrder;
    const nextNeighborOrder = currentOrder === neighborOrder ? index : currentOrder;

    setErrors([]);
    setNotice('');
    setBusyPhotoId(current.id);
    try {
      await updateRoomPhoto(room.id, neighbor.id, {
        sort_order: Math.max(0, Math.min(999, nextNeighborOrder)),
      });
      const updatedRoom = await updateRoomPhoto(room.id, current.id, {
        sort_order: Math.max(0, Math.min(999, nextCurrentOrder)),
      });
      setNotice('Urutan foto berhasil diperbarui.');
      await onRoomUpdated(updatedRoom);
    } catch (err) {
      handleApiError(err, 'Gagal mengubah urutan foto.');
    } finally {
      setBusyPhotoId(null);
    }
  }

  async function handleDelete(photoId) {
    if (isAnyBusy) return;
    setErrors([]);
    setNotice('');
    setBusyPhotoId(photoId);
    try {
      const updatedRoom = await deleteRoomPhoto(room.id, photoId);
      setConfirmDeleteId(null);
      setNotice('Foto berhasil dihapus.');
      await onRoomUpdated(updatedRoom);
    } catch (err) {
      handleApiError(err, 'Gagal menghapus foto.');
    } finally {
      setBusyPhotoId(null);
    }
  }

  return (
    <section
      ref={sectionRef}
      id="room-photos-section"
      aria-labelledby="room-photos-heading"
      className="mt-6 pt-6 border-t border-slate-200"
    >
      <div className="mb-3">
        <h3 id="room-photos-heading" className="text-sm font-bold text-slate-900">
          Foto Kamar ({photos.length})
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Format JPG, PNG, atau WEBP. Maksimal {ROOM_LIMITS.MAX_PHOTOS_PER_UPLOAD} foto sekaligus,
          ukuran maksimal 5 MB per file.
        </p>
      </div>

      {errors.length > 0 && (
        <div
          role="alert"
          className="mb-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700"
        >
          {errors.length === 1 ? (
            <p>{errors[0]}</p>
          ) : (
            <ul className="list-disc pl-4 space-y-0.5">
              {errors.map((msg, idx) => (
                <li key={idx}>{msg}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      {notice && (
        <p
          role="status"
          className="mb-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800"
        >
          {notice}
        </p>
      )}

      {/* Area Pilih & Unggah Foto */}
      <div className="rounded-xl bg-slate-50 border-2 border-dashed border-slate-300 p-4 mb-4">
        <p className="text-xs font-semibold text-slate-700 mb-2.5">Tambah Foto Kamar</p>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={fileInputRef}
            id="room-photo-upload"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={handleFileChange}
            disabled={isAnyBusy}
            className="sr-only peer"
          />
          <label
            htmlFor="room-photo-upload"
            className={`inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-4 py-2.5 rounded-xl border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-sky-500/50 peer-focus-visible:outline-none ${
              isAnyBusy
                ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed pointer-events-none'
                : 'bg-white hover:bg-sky-50 text-sky-700 border-sky-300 cursor-pointer shadow-2xs'
            }`}
          >
            <ImagePlus className="w-4 h-4" aria-hidden="true" />
            <span>Pilih Foto</span>
          </label>

          <button
            type="button"
            onClick={handleUpload}
            disabled={isAnyBusy || selectedFiles.length === 0}
            className="inline-flex items-center justify-center gap-1.5 bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500/40 cursor-pointer disabled:cursor-not-allowed"
          >
            {uploading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Mengunggah...</span>
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>Unggah{selectedFiles.length > 0 ? ` (${selectedFiles.length})` : ''}</span>
              </>
            )}
          </button>

          {selectedFiles.length > 0 && !isAnyBusy && (
            <button
              type="button"
              onClick={handleClearSelection}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 px-2.5 py-2 rounded-lg hover:bg-slate-200/70 transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500/30 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Batal Pilih</span>
            </button>
          )}
        </div>

        {selectedFiles.length > 0 ? (
          <ul className="mt-3 space-y-1 text-xs text-slate-700 bg-white rounded-lg border border-slate-200 p-2.5">
            {selectedFiles.map((file, idx) => (
              <li key={`${file.name}-${idx}`} className="flex items-center justify-between gap-2">
                <span className="truncate font-medium">{file.name}</span>
                <span className="shrink-0 text-[11px] text-slate-500">
                  {formatFileSize(file.size)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2.5 text-xs text-slate-500">
            Klik <strong>Pilih Foto</strong> untuk memilih satu atau beberapa gambar, lalu klik{' '}
            <strong>Unggah</strong>.
          </p>
        )}
      </div>

      {/* Daftar Foto */}
      {photos.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-6 text-center text-slate-500">
          <ImageOff className="w-7 h-7 mx-auto mb-1.5 text-slate-400" aria-hidden="true" />
          <p className="text-xs font-medium">Belum ada foto untuk kamar {room.code}.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {photos.map((photo, index) => {
            const isBusy = busyPhotoId === photo.id;
            const imgBroken = Boolean(failedImages[photo.id]);

            return (
              <div
                key={photo.id}
                className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
                  {!imgBroken ? (
                    <img
                      src={photo.url}
                      alt={`Foto kamar ${room.code} urutan ${index + 1}`}
                      onError={() => setFailedImages((prev) => ({ ...prev, [photo.id]: true }))}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 p-3">
                      <ImageOff className="w-6 h-6 mb-1" aria-hidden="true" />
                      <span className="text-[11px]">Gambar tidak dapat dimuat</span>
                    </div>
                  )}

                  {photo.is_cover && (
                    <span className="absolute top-2 left-2 inline-flex items-center gap-1 bg-emerald-600 text-white text-[11px] font-semibold px-2 py-0.5 rounded-full shadow-xs">
                      <Star className="w-3 h-3 fill-current" aria-hidden="true" />
                      Foto Utama
                    </span>
                  )}

                  <span className="absolute top-2 right-2 bg-slate-900/75 text-white text-[11px] font-semibold px-2 py-0.5 rounded-md">
                    #{index + 1}
                  </span>
                </div>

                <div className="p-2.5 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70">
                  <div className="flex flex-wrap items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleMove(index, -1)}
                      disabled={isAnyBusy || index === 0}
                      aria-label={`Geser foto ${index + 1} ke kiri`}
                      title="Geser ke kiri"
                      className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-sky-500/30 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(index, 1)}
                      disabled={isAnyBusy || index === photos.length - 1}
                      aria-label={`Geser foto ${index + 1} ke kanan`}
                      title="Geser ke kanan"
                      className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-sky-500/30 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>

                    {!photo.is_cover && (
                      <button
                        type="button"
                        onClick={() => handleSetCover(photo.id)}
                        disabled={isAnyBusy}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 cursor-pointer disabled:cursor-not-allowed"
                      >
                        {isBusy ? (
                          <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                        ) : (
                          <Star className="w-3 h-3" aria-hidden="true" />
                        )}
                        <span>{isBusy ? 'Menyimpan...' : 'Jadikan Foto Utama'}</span>
                      </button>
                    )}
                  </div>

                  {confirmDeleteId === photo.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleDelete(photo.id)}
                        disabled={isAnyBusy}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-rose-500/40 cursor-pointer disabled:cursor-not-allowed"
                      >
                        {isBusy && <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />}
                        <span>{isBusy ? 'Menghapus...' : 'Yakin Hapus'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        disabled={isAnyBusy}
                        className="text-[11px] font-medium px-2 py-1 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(photo.id)}
                      disabled={isAnyBusy}
                      aria-label={`Hapus foto ${index + 1}`}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1.5 rounded-lg border border-rose-200 bg-white text-rose-700 hover:bg-rose-50 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-rose-500/30 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Hapus</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
