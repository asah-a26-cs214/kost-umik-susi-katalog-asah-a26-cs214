import { useState, useEffect } from 'react';
import { MessageCircle } from 'lucide-react';
import { getPropertySettings, trackRoomEvent } from '../services/api';

const DEFAULT_TEMPLATE =
  'Halo pengelola Kost Umik Susi, saya tertarik dengan kamar kode {kode} ({tipe}). Apakah kamar ini masih tersedia?';

function buildFallbackWaUrl(property, room) {
  const phone = (property?.whatsapp_number || '').replace(/[^0-9]/g, '');
  if (!phone) return null;

  const template = property?.wa_message_template || DEFAULT_TEMPLATE;
  const text = template
    .replaceAll('{kode}', room.code)
    .replaceAll('{tipe}', room.room_type)
    .replaceAll('{code}', room.code)
    .replaceAll('{room_type}', room.room_type);

  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export default function WhatsAppButton({ room, className = '' }) {
  const serverWaUrl = room?.whatsapp_url || null;
  const [property, setProperty] = useState(null);
  const [loaded, setLoaded] = useState(Boolean(serverWaUrl));

  useEffect(() => {
    if (serverWaUrl) return;

    let active = true;
    getPropertySettings()
      .then((data) => {
        if (active) setProperty(data);
      })
      .catch(() => {
        if (active) setProperty(null);
      })
      .finally(() => {
        if (active) setLoaded(true);
      });

    return () => {
      active = false;
    };
  }, [serverWaUrl]);

  if (!loaded) {
    return (
      <button
        type="button"
        disabled
        className={`inline-flex items-center justify-center gap-2 bg-emerald-600/60 text-white font-semibold py-3 px-5 rounded-xl cursor-wait ${className}`}
      >
        <MessageCircle className="w-5 h-5" />
        <span>Memuat WhatsApp...</span>
      </button>
    );
  }

  const waUrl = serverWaUrl || buildFallbackWaUrl(property, room);

  if (!waUrl) {
    return (
      <button
        type="button"
        disabled
        className={`inline-flex items-center justify-center gap-2 bg-slate-300 text-slate-600 font-semibold py-3 px-5 rounded-xl cursor-not-allowed ${className}`}
      >
        <MessageCircle className="w-5 h-5" />
        <span>Nomor WhatsApp belum tersedia</span>
      </button>
    );
  }

  return (
    <a
      href={waUrl}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => trackRoomEvent(room.code, 'wa_click')}
      className={`inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-semibold py-3 px-5 rounded-xl shadow-sm transition-colors ${className}`}
    >
      <MessageCircle className="w-5 h-5" />
      <span>Tanya via WhatsApp</span>
    </a>
  );
}
