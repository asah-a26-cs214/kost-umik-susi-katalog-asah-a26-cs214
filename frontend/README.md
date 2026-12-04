# Frontend — Katalog Online Kost Umik Susi

Aplikasi web *mobile-first* untuk katalog kamar Kost Umik Susi (Tim Capstone A26-CS214).

## Tech Stack
- React 19 (Vite 8)
- React Router DOM 7
- Tailwind CSS v4
- Lucide React
- `qrcode.react`

## Cara Menjalankan Lokal
1. Masuk ke folder `frontend`:
   ```bash
   cd frontend
   npm install
   ```
2. Salin `.env.example` menjadi `.env` (kosongkan `VITE_API_BASE_URL` untuk mode data simulasi lokal, atau isi dengan URL backend API saat integrasi):
   ```bash
   cp .env.example .env
   ```
3. Jalankan server pengembangan:
   ```bash
   npm run dev
   ```

## Perintah Penting
- `npm run dev` — menjalankan Vite dev server lokal
- `npm run build` — membangun bundle produksi ke folder `dist/`
- `npm run preview` — pratinjau hasil build produksi
- `npm run lint` — menjalankan ESLint
- `node --test src/utils/*.test.js` — menjalankan unit test utilitas frontend
