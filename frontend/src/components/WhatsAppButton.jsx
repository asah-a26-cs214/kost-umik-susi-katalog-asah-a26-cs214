import { MessageCircle } from 'lucide-react';
import propertyDummy from '../data/property.dummy.json';

export default function WhatsAppButton({ room, className = '' }) {
  const phone = propertyDummy.whatsapp_number.replace(/[^0-9]/g, '');

  const rawMessage = propertyDummy.wa_message_template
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