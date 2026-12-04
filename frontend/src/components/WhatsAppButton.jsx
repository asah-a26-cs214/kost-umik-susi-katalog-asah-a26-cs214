import { useState, useEffect } from 'react';
import { MessageCircle } from 'lucide-react';
import { getPropertySettings } from '../services/api';

export default function WhatsAppButton({ room, className = '' }) {
  const [property, setProperty] = useState(null);

  useEffect(() => {
    let active = true;
    getPropertySettings()
      .then((data) => {
        if (active) setProperty(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!property) {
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

  const phone = (property.whatsapp_number || '').replace(/[^0-9]/g, '');
  const rawMessage = (property.wa_message_template || '')
    .replace('{code}', room.code)
    .replace('{room_type}', room.room_type);

  const waUrl = `https://wa.me/${phone}?text=${encodeURIComponent(rawMessage)}`;

  return (
    <a
      href={waUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-semibold py-3 px-5 rounded-xl shadow-sm transition-colors ${className}`}
    >
      <MessageCircle className="w-5 h-5" />
      <span>Tanya via WhatsApp</span>
    </a>
  );
}