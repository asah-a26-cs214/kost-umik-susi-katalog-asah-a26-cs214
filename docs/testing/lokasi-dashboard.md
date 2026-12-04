# Pengujian Peta Lokasi dan Dashboard Ringkasan

- Penguji: Azim Saqyal Huda
- Tanggal: 5 Desember 2026
- Versi: branch `main`, server lokal (`npm run dev -- --host`)
- Perangkat: laptop Windows (Chrome) dan HP Samsung A57 (Chrome)

| Kode | Skenario | Hasil yang diharapkan | Hasil aktual | Status | Bukti |
|---|---|---|---|---|---|
| L-01 | Lokasi Kost di desktop | Alamat dan peta tampil, pin sesuai | Sesuai | Lulus | `lokasi-desktop.png` |
| L-02 | Tombol Google Maps di desktop | Membuka "Kos Umi" | Sesuai | Lulus | `lokasi-gmaps.png` |
| L-03 | Peta gagal dimuat | Alamat dan tombol tetap tampil | Kotak peta error, alamat dan tombol tetap tampil | Lulus | `lokasi-peta-gagal.png` |
| L-04 | Lokasi Kost di HP | Tampil rapi, tanpa geser samping | Alamat, peta, tombol pas di layar; halaman tidak bisa digeser ke samping | Lulus | `lokasi-hp.jpg` |
| L-05 | Tombol Google Maps di HP | Membuka "Kos Umi" | Aplikasi Maps membuka "Kos Umi" | Lulus | `lokasi-gmaps-hp.jpg` |
| D-01 | Dashboard data kosong di desktop | Semua angka 0 dan ada keterangan data kosong | Sesuai | Lulus | `dashboard-desktop.png` |
| D-02 | Dashboard data kosong di HP | Kartu dua kolom dan terbaca | Sesuai | Lulus | `dashboard-hp.jpg` |

## Catatan metode

- L-03 disimulasikan dengan mengganti sementara domain peta di `LocationSection.jsx` menjadi `peta.invalid`, lalu kode dikembalikan. Aturan blokir di Chrome DevTools tidak berpengaruh pada peta.

## Temuan

- Header katalog masih tertulis "Area Kampus UPN Surabaya", sedangkan alamat kost di Rungkut.

## Belum diuji

- Dashboard dengan data kamar (belum tersambung ke API).
- Proteksi login halaman `/admin`.
- Aplikasi versi online.
