import { useState, useRef } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { X, Copy, Check, Share2, Download } from 'lucide-react';

export default function ShareQRModal({ isOpen, onClose, title, path = '/' }) {
  const [copied, setCopied] = useState(false);
  const qrRef = useRef(null);

  if (!isOpen) return null;

  // Pastikan selalu mengarah ke URL publik (bukan /admin)
  const safePath = path.startsWith('/admin') ? '/' : path;
  const publicUrl = `${window.location.origin}${safePath}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      alert('Gagal menyalin tautan. Silakan salin manual dari kotak tautan.');
    }
  };

  const handleShareWA = () => {
    const text = `Lihat informasi ${title} di Kost Umik Susi: ${publicUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const handleDownloadQR = () => {
    const canvas = qrRef.current?.querySelector('canvas');
    if (!canvas) return;
    const pngUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = pngUrl;
    link.download = `qr-${title.toLowerCase().replace(/\s+/g, '-')}.png`;
    link.click();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-slate-900 text-base">Bagikan {title}</h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* QR Code */}
        <div
          ref={qrRef}
          className="flex flex-col items-center justify-center bg-slate-50 border border-slate-200 rounded-xl p-5 mb-4"
        >
          <QRCodeCanvas
            value={publicUrl}
            size={180}
            bgColor="#ffffff"
            fgColor="#0f172a"
            level="M"
            includeMargin
          />
          <p className="text-xs text-slate-500 mt-2 text-center">
            Pindai QR Code ini untuk membuka halaman langsung di HP tanpa login.
          </p>
        </div>

        {/* Kotak Tautan + Salin */}
        <div className="flex items-center gap-2 mb-3">
          <input
            type="text"
            readOnly
            value={publicUrl}
            className="w-full text-xs bg-slate-100 border border-slate-200 rounded-lg px-3 py-2 text-slate-600 truncate"
          />
          <button
            onClick={handleCopy}
            className="shrink-0 inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-3 py-2 rounded-lg transition-colors"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Tersalin' : 'Salin'}</span>
          </button>
        </div>

        {/* Tombol Aksi */}
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={handleShareWA}
            className="inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold py-2.5 px-3 rounded-xl transition-colors"
          >
            <Share2 className="w-4 h-4" /> Share WA
          </button>
          <button
            onClick={handleDownloadQR}
            className="inline-flex items-center justify-center gap-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-semibold py-2.5 px-3 rounded-xl transition-colors"
          >
            <Download className="w-4 h-4" /> Unduh QR
          </button>
        </div>
      </div>
    </div>
  );
}