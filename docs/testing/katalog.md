# Catatan Pengujian Modul Katalog Publik

- **Tim:** A26-CS214 — Kost Umik Susi
- **Penanggung Jawab Modul:** Muhammad Darren Alfarezel
- **Versi Aplikasi:** v0.1 (Frontend MVP dengan data simulasi `rooms.dummy.json`)
- **Perangkat & Browser Uji:** Laptop (Chrome DevTools Mobile View `375px` & Desktop) — *akan diuji ulang di HP fisik setelah deployment publik*
- **Tanggal Pengujian Awal:** 28 November 2026

> **Catatan:** Seluruh pengujian tahap ini menggunakan data simulasi (`data_source: dummy_simulasi`). Pengujian ulang (*re-test*) wajib dilakukan setelah integrasi Backend API dan data terverifikasi dari PIC UMKM.

---

## Tabel Hasil Pengujian Fungsional

| ID & Fitur | Skenario & Langkah Uji | Hasil Diharapkan | Hasil Aktual | Status | Bukti | Uji Ulang |
| :--- | :--- | :--- | :--- | :---: | :--- | :--- |
| **FR-01** Daftar Kamar | Buka `/` di tampilan HP (`375px`) dan desktop. | Seluruh kamar aktif & terverifikasi tampil dengan foto, kode, tipe, harga, lokasi bangunan, dan status. Tampilan responsif tanpa *horizontal scroll*. | Seluruh 4 kamar simulasi aktif & terverifikasi tampil lengkap (foto, kode, tipe, harga, lokasi bangunan, status) serta responsif di layar HP maupun desktop tanpa *horizontal scroll* | Lulus | `fr01-tampilankatalogdekstop.png` `fr01-tampilankatalogmobile1.png` `fr01-tampilankatalogmobile2.png` | - |
| **FR-01** Fallback Foto | Cek kamar `B-02` yang memiliki `cover_photo` kosong. | Muncul tampilan pengganti (*fallback UI*) ikon + teks "Foto belum tersedia", layout kartu tidak rusak. | Kartu kamar `B-02` menampilkan ikon `ImageOff` dan teks "Foto belum tersedia" dengan proporsi kartu tetap rapi. | Lulus | `fr01-detailkamarB-02dekstop.png` `fr01-detailkamarB-02mobile` | - |
| **FR-02** Detail Kamar (Normal) | Klik kartu kamar `D-01` menuju `/kamar/D-01`. | Halaman detail menampilkan foto, kode, tipe, harga, lokasi bangunan, luas, fasilitas, status, dan waktu pembaruan terakhir. | Halaman `/kamar/D-01` terbuka dengan seluruh informasi lengkap sesuai data simulasi dan tata letak rapi di layar HP. | Lulus | `fr02-detailkamarD-01dekstop.png` `fr02-detailkamarD-01mobile.png` | - |
| **FR-02** Detail Kamar (Kode Invalid) | Akses langsung URL `/kamar/X-99`. | Muncul pesan error "Kamar Tidak Ditemukan" dan tombol kembali ke katalog `/`. | Halaman menampilkan pesan "Kamar Tidak Ditemukan" untuk kode `X-99` beserta tombol "Kembali ke Katalog" yang berfungsi kembali ke `/`. | Lulus / Belum diuji | `fr02-kode-invalid.png` | - |
| **FR-03** Status Ketersediaan | Cek badge status pada `D-01` (`available`), `D-02` (`occupied`), dan `B-02` (`unconfirmed`). | Status tampil sesuai (`Tersedia`, `Terisi`, `Belum Terkonfirmasi`). Kamar `unconfirmed` tidak dihitung sebagai kamar tersedia di header. | Badge status tampil sesuai warna dan label masing-masing; hitungan di header hanya menghitung kamar berstatus `available` (2 kamar tersedia). | Lulus / Belum diuji | `fr03-D-01Terisi.png` `fr03-D-02Tersedia.png` `fr03-B-02BelumTerkonfirmasi.png` | - |
| **FR-04** Tombol WhatsApp | Di `/kamar/D-01`, klik tombol **Tanya via WhatsApp**. | Membuka tab `wa.me` ke nomor pengelola dengan pesan *template* berisi kode `D-01` dan tipe kamar. Pesan tidak terkirim otomatis dan bisa diedit. | Tab baru `wa.me` terbuka ke nomor pengelola dengan pesan *template* berisi kode `D-01` dan tipe kamar; pesan tidak terkirim otomatis dan dapat diedit. | Lulus | `fr04-whatsapp.png` | - |
| **FR-06** Share Tautan & QR (Katalog) | Di `/`, klik tombol **Bagikan**, coba **Salin**, **Share WA**, dan **Unduh QR**. | Modal menampilkan QR Code URL publik (`/`), tautan tersalin, Share WA terbuka, dan file `.png` terunduh. Tidak mengarah ke `/admin`. | Modal QR Code tampil dengan URL publik (`/`). Tombol Salin, Share WA, dan Unduh QR (PNG) berjalan sesuai ekspektasi tanpa mengarah ke `/admin`. | Lulus / Belum diuji | `fr06-qr-katalog.png` | - |
| **FR-06** Share Tautan & QR (Detail) | Di `/kamar/D-01`, klik tombol **Bagikan** lalu cek URL & QR Code. | QR Code dan tautan mengarah langsung ke `/kamar/D-01` tanpa meminta login. | *(Isi setelah uji)* | Lulus / Belum diuji | `screenshots/fr06-qr-detail.png` | - |
| **FR-07** Kamar Paling Diminati | Pengecekan ketersediaan data acuan dari PIC UMKM. | Peringkat bersumber dari data acuan yang disetujui pengelola (bukan klik/clustering). | Menunggu konfirmasi definisi, periode, dan data acuan dari PIC UMKM. | Belum diuji | - | - |

---

## Ringkasan & Tindak Lanjut
- **Lulus (Data Simulasi):** FR-01, FR-02, FR-03, FR-04, FR-06 *(sesuaikan setelah bukti lengkap)*.
- **Belum Diuji:** FR-07 (menunggu konfirmasi `[KONFIRMASI]` dari PIC UMKM) dan pengujian integrasi API + HP fisik pasca-*deployment*.