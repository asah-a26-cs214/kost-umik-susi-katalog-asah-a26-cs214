import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { X, Loader2, ImagePlus, Trash2 } from 'lucide-react';
import { createAdminRoom, updateAdminRoom, uploadRoomPhotos } from '../api/admin';
import { extractApiFieldErrors, getAdminErrorMessage } from '../utils/adminError';
import {
  HOUSE_OPTIONS,
  ROOM_LIMITS,
  ROOM_STATUS_OPTIONS,
  VERIFICATION_OPTIONS,
  extractRoomFacilityIds,
  toggleFacilityId,
  validatePhotoFiles,
  validateRoomForm,
} from '../utils/adminValidation';
import {
  findAcFacilityId,
  hasAcFacilitySelected,
  mergeLegacyAcFacilityId,
  resolveAutoRoomType,
} from '../utils/roomAcHelper';
import RoomPhotoManager from './RoomPhotoManager';

const ROOM_FORM_FIELDS = [
  'code',
  'room_type',
  'house',
  'price_monthly',
  'size_m2',
  'description',
  'status',
  'verification_status',
];

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function buildInitialValues(room) {
  if (room) {
    return {
      code: room.code ?? '',
      room_type: room.room_type ?? '',
      house: room.house ?? 'depan',
      price_monthly:
        room.price_monthly !== undefined && room.price_monthly !== null
          ? String(room.price_monthly)
          : '',
      size_m2: room.size_m2 !== undefined && room.size_m2 !== null ? String(room.size_m2) : '',
      description: room.description ?? '',
      status: room.status ?? 'unconfirmed',
      verification_status: room.verification_status ?? 'draft',
      facility_ids: extractRoomFacilityIds(room),
    };
  }
  return {
    code: '',
    room_type: '',
    house: 'depan',
    price_monthly: '',
    size_m2: '',
    description: '',
    status: 'available',
    verification_status: 'verified',
    facility_ids: [],
  };
}

function sameIdSet(a, b) {
  const sa = [...new Set(a || [])].sort((x, y) => x - y);
  const sb = [...new Set(b || [])].sort((x, y) => x - y);
  if (sa.length !== sb.length) return false;
  return sa.every((val, idx) => val === sb[idx]);
}

export default function RoomFormModal({
  mode,
  room,
  facilities = [],
  facilitiesLoading = false,
  facilitiesError = '',
  initialPhotoError = '',
  onClose,
  onSaved,
  onRoomUpdated,
  onRoomNotFound,
  onCreatePhotoError,
}) {
  const [initialValues] = useState(() => buildInitialValues(room));
  const [values, setValues] = useState(initialValues);
  const [acManuallyToggled, setAcManuallyToggled] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const acFacilityId = findAcFacilityId(facilities);
  const effectiveFacilityIds = useMemo(
    () =>
      mode === 'edit' && !acManuallyToggled
        ? mergeLegacyAcFacilityId(values.facility_ids, Boolean(room?.has_ac), facilities)
        : values.facility_ids,
    [mode, acManuallyToggled, values.facility_ids, room?.has_ac, facilities],
  );
  const baselineFacilityIds = useMemo(
    () =>
      mode === 'edit'
        ? mergeLegacyAcFacilityId(initialValues.facility_ids, Boolean(room?.has_ac), facilities)
        : initialValues.facility_ids,
    [mode, initialValues.facility_ids, room?.has_ac, facilities],
  );

  // State foto sementara khusus form Tambah
  const createPhotoInputRef = useRef(null);
  const previewUrlsRef = useRef([]);
  const photoCounterRef = useRef(0);
  const [queuedPhotos, setQueuedPhotos] = useState([]);
  const [photoErrors, setPhotoErrors] = useState([]);

  const isDirty = useMemo(() => {
    if (queuedPhotos.length > 0) return true;
    const keys = [
      'code',
      'room_type',
      'house',
      'price_monthly',
      'size_m2',
      'description',
      'status',
      'verification_status',
    ];
    for (const key of keys) {
      if (values[key] !== initialValues[key]) return true;
    }
    return !sameIdSet(effectiveFacilityIds, baselineFacilityIds);
  }, [values, initialValues, effectiveFacilityIds, baselineFacilityIds, queuedPhotos.length]);

  const requestClose = useCallback(() => {
    if (submitting) return;
    if (isDirty) {
      setConfirmDiscard(true);
      return;
    }
    onClose();
  }, [submitting, isDirty, onClose]);

  useEffect(() => {
    const urlsRef = previewUrlsRef;
    return () => {
      for (const url of urlsRef.current) {
        URL.revokeObjectURL(url);
      }
      urlsRef.current = [];
    };
  }, []);

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape' && !submitting) {
        requestClose();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [requestClose, submitting]);

  function handleChange(name, value) {
    setConfirmDiscard(false);
    setValues((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  }

  function handleToggleFacility(facilityId) {
    setConfirmDiscard(false);
    const nextIds = toggleFacilityId(effectiveFacilityIds, facilityId);
    const isTogglingAc = acFacilityId !== null && Number(facilityId) === acFacilityId;

    if (isTogglingAc) {
      setAcManuallyToggled(true);
    }

    setValues((prev) => {
      if (!isTogglingAc) {
        return { ...prev, facility_ids: nextIds };
      }
      const nextRoomType = resolveAutoRoomType(prev.room_type, nextIds.includes(acFacilityId));
      return { ...prev, facility_ids: nextIds, room_type: nextRoomType };
    });

    if (isTogglingAc && fieldErrors.room_type) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.room_type;
        return next;
      });
    }
  }

  function handleSelectCreatePhotos(e) {
    setConfirmDiscard(false);
    setPhotoErrors([]);
    const picked = Array.from(e.target.files || []);
    if (createPhotoInputRef.current) {
      createPhotoInputRef.current.value = '';
    }
    if (picked.length === 0) return;

    const combinedFiles = [...queuedPhotos.map((item) => item.file), ...picked];
    const check = validatePhotoFiles(combinedFiles);
    if (!check.valid) {
      setPhotoErrors(check.errors);
      return;
    }

    const newItems = picked.map((file) => {
      photoCounterRef.current += 1;
      const previewUrl = URL.createObjectURL(file);
      previewUrlsRef.current.push(previewUrl);
      return {
        id: `pending-${photoCounterRef.current}`,
        file,
        previewUrl,
      };
    });

    setQueuedPhotos((prev) => [...prev, ...newItems]);
  }

  function handleRemoveCreatePhoto(itemId) {
    setPhotoErrors([]);
    setQueuedPhotos((prev) => {
      const target = prev.find((item) => item.id === itemId);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
        previewUrlsRef.current = previewUrlsRef.current.filter((u) => u !== target.previewUrl);
      }
      return prev.filter((item) => item.id !== itemId);
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    setConfirmDiscard(false);
    setServerError('');
    setPhotoErrors([]);

    // Jika daftar fasilitas gagal dimuat saat Edit dan belum ada data fasilitas, jangan menimpa fasilitas kamar lama
    const shouldOmitFacilities =
      mode === 'edit' && Boolean(facilitiesError) && facilities.length === 0;
    const derivedHasAc = shouldOmitFacilities
      ? Boolean(room?.has_ac)
      : hasAcFacilitySelected(effectiveFacilityIds, facilities);
    const formForValidation = shouldOmitFacilities
      ? { ...values, has_ac: derivedHasAc, facility_ids: undefined }
      : { ...values, has_ac: derivedHasAc, facility_ids: effectiveFacilityIds };

    const validation = validateRoomForm(formForValidation);
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }

    if (mode === 'create' && queuedPhotos.length > 0) {
      const photoCheck = validatePhotoFiles(queuedPhotos.map((item) => item.file));
      if (!photoCheck.valid) {
        setPhotoErrors(photoCheck.errors);
        return;
      }
    }

    setFieldErrors({});
    setSubmitting(true);
    setSubmitStatus('Menyimpan data kamar...');
    try {
      if (mode === 'edit' && room) {
        const saved = await updateAdminRoom(room.id, validation.payload);
        await onSaved(saved, 'edit');
        return;
      }

      const savedRoom = await createAdminRoom(validation.payload);
      const uploadedPhotos = [];

      if (queuedPhotos.length > 0) {
        for (let i = 0; i < queuedPhotos.length; i += 1) {
          const item = queuedPhotos[i];
          setSubmitStatus(`Mengunggah foto ${i + 1}/${queuedPhotos.length}...`);
          try {
            const uploaded = await uploadRoomPhotos(savedRoom.id, [item.file]);
            uploadedPhotos.push(...uploaded);
          } catch (uploadErr) {
            if (uploadErr?.status === 401) return;
            const roomWithUploaded = {
              ...savedRoom,
              photos: [...(savedRoom.photos || []), ...uploadedPhotos],
            };
            const uploadedInfo =
              uploadedPhotos.length > 0 ? ` (${uploadedPhotos.length} foto terunggah)` : '';
            const errMsg = getAdminErrorMessage(uploadErr, 'Gagal mengunggah foto');
            const message = `Kamar ${savedRoom.code} sudah tersimpan${uploadedInfo}, tetapi gagal mengunggah foto "${item.file.name}": ${errMsg}. Silakan ulangi unggah foto di bawah ini.`;
            await onCreatePhotoError(roomWithUploaded, message);
            return;
          }
        }
      }

      const finalRoom = {
        ...savedRoom,
        photos: [...(savedRoom.photos || []), ...uploadedPhotos],
      };
      await onSaved(finalRoom, 'create', uploadedPhotos.length);
    } catch (err) {
      if (err?.status === 401) return;
      if (err?.status === 404) {
        setServerError('Kamar tidak ditemukan atau sudah dihapus. Daftar kamar telah dimuat ulang.');
        onRoomNotFound?.();
        return;
      }
      const { fieldErrors: apiFields, summaryError } = extractApiFieldErrors(err, ROOM_FORM_FIELDS);
      if (Object.keys(apiFields).length > 0) {
        setFieldErrors(apiFields);
      }
      setServerError(summaryError);
    } finally {
      setSubmitting(false);
      setSubmitStatus('');
    }
  }

  const inputBase =
    'w-full text-sm bg-white border rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500';
  const inputBorder = (field) => (fieldErrors[field] ? 'border-rose-400' : 'border-slate-300');

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="room-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] bg-white rounded-2xl border border-slate-200 shadow-xl flex flex-col overflow-hidden">
        <div className="shrink-0 flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-200">
          <div>
            <h2 id="room-modal-title" className="text-base font-bold text-slate-900">
              {mode === 'edit' ? `Edit Kamar ${room?.code ?? ''}` : 'Tambah Kamar Baru'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {mode === 'edit'
                ? 'Perbarui detail kamar atau gulir ke bawah untuk mengunggah dan mengelola foto kamar.'
                : 'Lengkapi detail kamar, pilih fasilitas, dan tambahkan foto kamar.'}
            </p>
          </div>
          <button
            type="button"
            onClick={requestClose}
            disabled={submitting}
            aria-label="Tutup dialog"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/30 cursor-pointer disabled:opacity-40"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {confirmDiscard && (
          <div
            role="alert"
            className="shrink-0 px-5 py-3 bg-amber-50 border-b border-amber-200 flex flex-wrap items-center justify-between gap-2"
          >
            <p className="text-xs font-medium text-amber-900">
              Ada perubahan yang belum disimpan. Yakin ingin menutup form?
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmDiscard(false)}
                className="text-xs font-semibold text-amber-900 bg-white hover:bg-amber-100 border border-amber-300 px-3 py-1.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/40 cursor-pointer"
              >
                Tetap Mengedit
              </button>
              <button
                type="button"
                onClick={onClose}
                className="text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 px-3 py-1.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500/40 cursor-pointer"
              >
                Tutup Tanpa Simpan
              </button>
            </div>
          </div>
        )}

        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 pb-6">
          <form id="room-admin-form" onSubmit={handleSubmit} noValidate className="space-y-4">
            {serverError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700"
              >
                {serverError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="room-code" className="block text-xs font-semibold text-slate-700 mb-1">
                  Kode Kamar <span className="text-rose-600">*</span>
                </label>
                <input
                  id="room-code"
                  type="text"
                  value={values.code}
                  onChange={(e) => handleChange('code', e.target.value)}
                  placeholder="Contoh: D-01"
                  maxLength={20}
                  aria-invalid={Boolean(fieldErrors.code)}
                  aria-describedby={fieldErrors.code ? 'room-code-err' : undefined}
                  className={`${inputBase} ${inputBorder('code')}`}
                />
                {fieldErrors.code && (
                  <p id="room-code-err" role="alert" className="mt-1 text-xs text-rose-600">
                    {fieldErrors.code}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="room-type" className="block text-xs font-semibold text-slate-700 mb-1">
                  Tipe Kamar <span className="text-rose-600">*</span>
                </label>
                <input
                  id="room-type"
                  type="text"
                  value={values.room_type}
                  onChange={(e) => handleChange('room_type', e.target.value)}
                  placeholder="Contoh: Kamar AC"
                  maxLength={50}
                  aria-invalid={Boolean(fieldErrors.room_type)}
                  aria-describedby={fieldErrors.room_type ? 'room-type-err' : undefined}
                  className={`${inputBase} ${inputBorder('room_type')}`}
                />
                {fieldErrors.room_type && (
                  <p id="room-type-err" role="alert" className="mt-1 text-xs text-rose-600">
                    {fieldErrors.room_type}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label htmlFor="room-house" className="block text-xs font-semibold text-slate-700 mb-1">
                  Bangunan <span className="text-rose-600">*</span>
                </label>
                <select
                  id="room-house"
                  value={values.house}
                  onChange={(e) => handleChange('house', e.target.value)}
                  aria-invalid={Boolean(fieldErrors.house)}
                  className={`${inputBase} ${inputBorder('house')}`}
                >
                  {HOUSE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {fieldErrors.house && (
                  <p role="alert" className="mt-1 text-xs text-rose-600">
                    {fieldErrors.house}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="room-price" className="block text-xs font-semibold text-slate-700 mb-1">
                  Harga / Bulan (Rp) <span className="text-rose-600">*</span>
                </label>
                <input
                  id="room-price"
                  type="number"
                  min={ROOM_LIMITS.MIN_PRICE_MONTHLY}
                  max={ROOM_LIMITS.MAX_PRICE_MONTHLY}
                  step={1000}
                  inputMode="numeric"
                  value={values.price_monthly}
                  onChange={(e) => handleChange('price_monthly', e.target.value)}
                  placeholder="Maks. 6.000.000"
                  aria-invalid={Boolean(fieldErrors.price_monthly)}
                  aria-describedby={fieldErrors.price_monthly ? 'room-price-err' : undefined}
                  className={`${inputBase} ${inputBorder('price_monthly')}`}
                />
                {fieldErrors.price_monthly && (
                  <p id="room-price-err" role="alert" className="mt-1 text-xs text-rose-600">
                    {fieldErrors.price_monthly}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="room-size" className="block text-xs font-semibold text-slate-700 mb-1">
                  Ukuran (m²)
                </label>
                <input
                  id="room-size"
                  type="number"
                  min={0.1}
                  max={ROOM_LIMITS.MAX_SIZE_M2}
                  step="0.1"
                  inputMode="numeric"
                  value={values.size_m2}
                  onChange={(e) => handleChange('size_m2', e.target.value)}
                  placeholder="Opsional, maks. 10"
                  aria-invalid={Boolean(fieldErrors.size_m2)}
                  aria-describedby={fieldErrors.size_m2 ? 'room-size-err' : undefined}
                  className={`${inputBase} ${inputBorder('size_m2')}`}
                />
                {fieldErrors.size_m2 && (
                  <p id="room-size-err" role="alert" className="mt-1 text-xs text-rose-600">
                    {fieldErrors.size_m2}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="room-status" className="block text-xs font-semibold text-slate-700 mb-1">
                  Status Ketersediaan
                </label>
                <select
                  id="room-status"
                  value={values.status}
                  onChange={(e) => handleChange('status', e.target.value)}
                  className={`${inputBase} ${inputBorder('status')}`}
                >
                  {ROOM_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {fieldErrors.status && (
                  <p role="alert" className="mt-1 text-xs text-rose-600">
                    {fieldErrors.status}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="room-verification" className="block text-xs font-semibold text-slate-700 mb-1">
                  Status Publikasi
                </label>
                <select
                  id="room-verification"
                  value={values.verification_status}
                  onChange={(e) => handleChange('verification_status', e.target.value)}
                  className={`${inputBase} ${inputBorder('verification_status')}`}
                >
                  {VERIFICATION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {fieldErrors.verification_status && (
                  <p role="alert" className="mt-1 text-xs text-rose-600">
                    {fieldErrors.verification_status}
                  </p>
                )}
              </div>
            </div>

            {/* Checklist Fasilitas Kamar (2 kolom) */}
            <fieldset>
              <legend className="text-xs font-semibold text-slate-700 mb-1.5">Fasilitas Kamar</legend>
              {facilitiesLoading ? (
                <p className="text-xs text-slate-500 inline-flex items-center gap-1.5">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-600" aria-hidden="true" />
                  <span>Memuat daftar fasilitas...</span>
                </p>
              ) : facilitiesError ? (
                <p role="alert" className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                  Gagal memuat daftar fasilitas ({facilitiesError}). Anda tetap dapat menyimpan data kamar.
                </p>
              ) : facilities.length === 0 ? (
                <p className="text-xs text-slate-500">Belum ada daftar fasilitas tersedia.</p>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {facilities.map((facility) => {
                    const checked = (effectiveFacilityIds || []).includes(facility.id);
                    return (
                      <label
                        key={facility.id}
                        className={`flex items-center gap-2 text-xs px-3 py-2 rounded-xl border cursor-pointer transition-colors ${
                          checked
                            ? 'bg-sky-50 border-sky-300 text-sky-800 font-semibold'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleFacility(facility.id)}
                          className="w-4 h-4 shrink-0 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                        />
                        <span className="truncate">{facility.name}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </fieldset>

            <div>
              <label htmlFor="room-description" className="block text-xs font-semibold text-slate-700 mb-1">
                Deskripsi
              </label>
              <textarea
                id="room-description"
                rows={3}
                maxLength={2000}
                value={values.description}
                onChange={(e) => handleChange('description', e.target.value)}
                placeholder="Catatan tambahan tentang fasilitas atau kondisi kamar..."
                aria-invalid={Boolean(fieldErrors.description)}
                aria-describedby={fieldErrors.description ? 'room-desc-err' : undefined}
                className={`${inputBase} ${inputBorder('description')}`}
              />
              {fieldErrors.description && (
                <p id="room-desc-err" role="alert" className="mt-1 text-xs text-rose-600">
                  {fieldErrors.description}
                </p>
              )}
            </div>

            {/* Pilih Foto di Form Tambah */}
            {mode === 'create' && (
              <div className="pt-2">
                <p className="text-xs font-semibold text-slate-700 mb-1.5">
                  Foto Kamar ({queuedPhotos.length}/{ROOM_LIMITS.MAX_PHOTOS_PER_UPLOAD})
                </p>
                <div className="rounded-xl bg-slate-50 border-2 border-dashed border-slate-300 p-3.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <input
                      ref={createPhotoInputRef}
                      id="create-room-photo-upload"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={handleSelectCreatePhotos}
                      disabled={submitting || queuedPhotos.length >= ROOM_LIMITS.MAX_PHOTOS_PER_UPLOAD}
                      className="sr-only peer"
                    />
                    <label
                      htmlFor="create-room-photo-upload"
                      className={`inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-xl border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-sky-500/50 peer-focus-visible:outline-none ${
                        submitting || queuedPhotos.length >= ROOM_LIMITS.MAX_PHOTOS_PER_UPLOAD
                          ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed pointer-events-none'
                          : 'bg-white hover:bg-sky-50 text-sky-700 border-sky-300 cursor-pointer shadow-2xs'
                      }`}
                    >
                      <ImagePlus className="w-4 h-4" aria-hidden="true" />
                      <span>Pilih Foto</span>
                    </label>
                    <span className="text-[11px] text-slate-500">
                      JPG, PNG, atau WEBP · maks. 5 MB/file, maks. {ROOM_LIMITS.MAX_PHOTOS_PER_UPLOAD} foto
                    </span>
                  </div>

                  {photoErrors.length > 0 && (
                    <div
                      role="alert"
                      className="mt-2.5 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700"
                    >
                      {photoErrors.length === 1 ? (
                        <p>{photoErrors[0]}</p>
                      ) : (
                        <ul className="list-disc pl-4 space-y-0.5">
                          {photoErrors.map((msg, idx) => (
                            <li key={idx}>{msg}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  {queuedPhotos.length > 0 && (
                    <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {queuedPhotos.map((item, idx) => (
                        <div
                          key={item.id}
                          className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col"
                        >
                          <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
                            <img
                              src={item.previewUrl}
                              alt={`Pratinjau foto ${idx + 1}: ${item.file.name}`}
                              className="w-full h-full object-cover"
                            />
                            {idx === 0 && (
                              <span className="absolute top-1.5 left-1.5 bg-emerald-600 text-white text-[10px] font-semibold px-1.5 py-0.5 rounded-full">
                                Utama
                              </span>
                            )}
                          </div>
                          <div className="p-2 flex items-center justify-between gap-1.5">
                            <div className="min-w-0">
                              <p className="text-[11px] font-medium text-slate-800 truncate">
                                {item.file.name}
                              </p>
                              <p className="text-[10px] text-slate-500">
                                {formatFileSize(item.file.size)}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveCreatePhoto(item.id)}
                              disabled={submitting}
                              aria-label={`Hapus foto ${item.file.name}`}
                              title="Hapus foto"
                              className="shrink-0 p-1.5 rounded-lg text-rose-700 hover:bg-rose-50 border border-rose-200 focus:outline-none focus:ring-2 focus:ring-rose-500/30 cursor-pointer disabled:opacity-40"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={requestClose}
                disabled={submitting}
                className="text-sm font-semibold text-slate-700 hover:bg-slate-100 border border-slate-200 px-4 py-2 rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500/30 cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500/40 cursor-pointer disabled:cursor-not-allowed"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                <span>
                  {submitting
                    ? submitStatus || 'Menyimpan...'
                    : mode === 'edit'
                      ? 'Simpan Perubahan'
                      : 'Tambah Kamar'}
                </span>
              </button>
            </div>
          </form>

          {mode === 'edit' && room && (
            <RoomPhotoManager
              room={room}
              onRoomUpdated={onRoomUpdated}
              onRoomNotFound={onRoomNotFound}
              initialError={initialPhotoError}
            />
          )}
        </div>
      </div>
    </div>
  );
}
