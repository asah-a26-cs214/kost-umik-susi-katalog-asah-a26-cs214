import { useEffect, useState } from 'react';
import { Loader2, AlertCircle, RotateCcw, Save } from 'lucide-react';
import { getAdminProperty, updateAdminProperty } from '../api/admin';
import { extractApiFieldErrors, getAdminErrorMessage } from '../utils/adminError';
import { validatePropertyForm } from '../utils/adminValidation';

const PROPERTY_FIELDS = [
  'name',
  'address',
  'maps_url',
  'latitude',
  'longitude',
  'whatsapp_number',
  'wa_message_template',
];

const EMPTY_FORM = {
  name: '',
  address: '',
  maps_url: '',
  latitude: '',
  longitude: '',
  whatsapp_number: '',
  wa_message_template: '',
};

function toFormValues(property) {
  if (!property) return { ...EMPTY_FORM };
  return {
    name: property.name ?? '',
    address: property.address ?? '',
    maps_url: property.maps_url ?? '',
    latitude: property.latitude !== null && property.latitude !== undefined ? String(property.latitude) : '',
    longitude: property.longitude !== null && property.longitude !== undefined ? String(property.longitude) : '',
    whatsapp_number: property.whatsapp_number ?? '',
    wa_message_template: property.wa_message_template ?? '',
  };
}

export default function AdminPropertyPage() {
  const [values, setValues] = useState(EMPTY_FORM);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadToken, setReloadToken] = useState(0);

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;

    async function fetchProperty() {
      try {
        const data = await getAdminProperty();
        if (active) {
          setValues(toFormValues(data));
          setUpdatedAt(data?.updated_at ?? null);
          setLoadError('');
        }
      } catch (err) {
        if (active) {
          setLoadError(getAdminErrorMessage(err, 'Gagal memuat informasi kost.'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchProperty();
    return () => {
      active = false;
    };
  }, [reloadToken]);

  function handleRetry() {
    setLoading(true);
    setLoadError('');
    setReloadToken((prev) => prev + 1);
  }

  function handleChange(name, value) {
    setValues((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError('');
    setNotice('');

    const validation = validatePropertyForm(values);
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setSaving(true);
    try {
      const updated = await updateAdminProperty(validation.payload);
      setValues(toFormValues(updated));
      setUpdatedAt(updated?.updated_at ?? null);
      setNotice('Informasi kost berhasil disimpan.');
    } catch (err) {
      if (err?.status === 401) return;
      const { fieldErrors: apiFields, summaryError } = extractApiFieldErrors(err, PROPERTY_FIELDS);
      if (Object.keys(apiFields).length > 0) {
        setFieldErrors(apiFields);
      }
      setSubmitError(summaryError);
    } finally {
      setSaving(false);
    }
  }

  const formattedUpdatedAt = updatedAt
    ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(
        new Date(updatedAt),
      )
    : '-';

  const inputBase =
    'w-full text-sm bg-white border rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500';
  const inputBorder = (field) => (fieldErrors[field] ? 'border-rose-400' : 'border-slate-300');

  return (
    <main className="max-w-3xl mx-auto px-4 py-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Pengaturan Info Kost</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Informasi nama, alamat, lokasi peta, dan kontak WhatsApp yang tampil di katalog publik.
          Terakhir diperbarui: {formattedUpdatedAt}
        </p>
      </div>

      {loading ? (
        <div className="mt-5 bg-white rounded-2xl border border-slate-200 p-10 flex flex-col items-center justify-center text-slate-500">
          <Loader2 className="w-7 h-7 animate-spin text-sky-600 mb-2" aria-hidden="true" />
          <p className="text-sm font-medium">Memuat informasi kost...</p>
        </div>
      ) : loadError ? (
        <div className="mt-5 bg-white rounded-2xl border border-rose-200 p-8 text-center">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-2" aria-hidden="true" />
          <p role="alert" className="font-semibold text-slate-800">
            {loadError}
          </p>
          <button
            type="button"
            onClick={handleRetry}
            className="mt-4 inline-flex items-center gap-1.5 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Coba Lagi</span>
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-5 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-4"
        >
          {notice && (
            <div
              role="status"
              className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm text-emerald-800"
            >
              {notice}
            </div>
          )}

          {submitError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs sm:text-sm text-rose-700"
            >
              {submitError}
            </div>
          )}

          <div>
            <label htmlFor="prop-name" className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Kost <span className="text-rose-600">*</span>
            </label>
            <input
              id="prop-name"
              type="text"
              maxLength={120}
              value={values.name}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="Contoh: Kost Umik Susi"
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? 'prop-name-err' : undefined}
              className={`${inputBase} ${inputBorder('name')}`}
            />
            {fieldErrors.name && (
              <p id="prop-name-err" role="alert" className="mt-1 text-xs text-rose-600">
                {fieldErrors.name}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="prop-address" className="block text-xs font-semibold text-slate-700 mb-1">
              Alamat Lengkap <span className="text-rose-600">*</span>
            </label>
            <textarea
              id="prop-address"
              rows={2}
              maxLength={300}
              value={values.address}
              onChange={(e) => handleChange('address', e.target.value)}
              placeholder="Alamat lengkap lokasi kost..."
              aria-invalid={Boolean(fieldErrors.address)}
              aria-describedby={fieldErrors.address ? 'prop-address-err' : undefined}
              className={`${inputBase} ${inputBorder('address')}`}
            />
            {fieldErrors.address && (
              <p id="prop-address-err" role="alert" className="mt-1 text-xs text-rose-600">
                {fieldErrors.address}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="prop-maps" className="block text-xs font-semibold text-slate-700 mb-1">
              Tautan Google Maps
            </label>
            <input
              id="prop-maps"
              type="url"
              maxLength={500}
              value={values.maps_url}
              onChange={(e) => handleChange('maps_url', e.target.value)}
              placeholder="https://maps.google.com/..."
              aria-invalid={Boolean(fieldErrors.maps_url)}
              aria-describedby={fieldErrors.maps_url ? 'prop-maps-err' : undefined}
              className={`${inputBase} ${inputBorder('maps_url')}`}
            />
            {fieldErrors.maps_url && (
              <p id="prop-maps-err" role="alert" className="mt-1 text-xs text-rose-600">
                {fieldErrors.maps_url}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="prop-lat" className="block text-xs font-semibold text-slate-700 mb-1">
                Latitude
              </label>
              <input
                id="prop-lat"
                type="number"
                step="any"
                min={-90}
                max={90}
                value={values.latitude}
                onChange={(e) => handleChange('latitude', e.target.value)}
                placeholder="Contoh: -7.3337"
                aria-invalid={Boolean(fieldErrors.latitude)}
                aria-describedby={fieldErrors.latitude ? 'prop-lat-err' : undefined}
                className={`${inputBase} ${inputBorder('latitude')}`}
              />
              {fieldErrors.latitude && (
                <p id="prop-lat-err" role="alert" className="mt-1 text-xs text-rose-600">
                  {fieldErrors.latitude}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="prop-lng" className="block text-xs font-semibold text-slate-700 mb-1">
                Longitude
              </label>
              <input
                id="prop-lng"
                type="number"
                step="any"
                min={-180}
                max={180}
                value={values.longitude}
                onChange={(e) => handleChange('longitude', e.target.value)}
                placeholder="Contoh: 112.7883"
                aria-invalid={Boolean(fieldErrors.longitude)}
                aria-describedby={fieldErrors.longitude ? 'prop-lng-err' : undefined}
                className={`${inputBase} ${inputBorder('longitude')}`}
              />
              {fieldErrors.longitude && (
                <p id="prop-lng-err" role="alert" className="mt-1 text-xs text-rose-600">
                  {fieldErrors.longitude}
                </p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="prop-wa" className="block text-xs font-semibold text-slate-700 mb-1">
              Nomor WhatsApp Pengelola
            </label>
            <input
              id="prop-wa"
              type="text"
              inputMode="numeric"
              value={values.whatsapp_number}
              onChange={(e) => handleChange('whatsapp_number', e.target.value)}
              placeholder="Contoh: 6281234567890"
              aria-invalid={Boolean(fieldErrors.whatsapp_number)}
              aria-describedby="prop-wa-help"
              className={`${inputBase} ${inputBorder('whatsapp_number')}`}
            />
            <p id="prop-wa-help" className="mt-1 text-[11px] text-slate-500">
              Format internasional diawali 62 tanpa tanda + atau spasi.
            </p>
            {fieldErrors.whatsapp_number && (
              <p role="alert" className="mt-1 text-xs text-rose-600">
                {fieldErrors.whatsapp_number}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="prop-wa-template" className="block text-xs font-semibold text-slate-700 mb-1">
              Template Pesan WhatsApp
            </label>
            <textarea
              id="prop-wa-template"
              rows={3}
              maxLength={500}
              value={values.wa_message_template}
              onChange={(e) => handleChange('wa_message_template', e.target.value)}
              placeholder="Halo, saya tertarik dengan kamar {kode} (tipe {tipe}). Apakah masih tersedia?"
              aria-invalid={Boolean(fieldErrors.wa_message_template)}
              aria-describedby="prop-wa-tpl-help"
              className={`${inputBase} ${inputBorder('wa_message_template')}`}
            />
            <p id="prop-wa-tpl-help" className="mt-1 text-[11px] text-slate-500">
              Gunakan <code>{'{kode}'}</code> dan <code>{'{tipe}'}</code> agar otomatis diisi sesuai kamar yang dibuka.
            </p>
            {fieldErrors.wa_message_template && (
              <p role="alert" className="mt-1 text-xs text-rose-600">
                {fieldErrors.wa_message_template}
              </p>
            )}
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500/40 cursor-pointer"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{saving ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
            </button>
          </div>
        </form>
      )}
    </main>
  );
}
