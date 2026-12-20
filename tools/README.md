# Portal Verifikasi Kredensial

## Saat hasil juri keluar
1. Simpan data sebagai `tools/private/master-ief2026.csv` (kolom mengikuti `tools/template-kredensial.csv`).
2. Taruh badge di `assets/badges/ief2026/`: `gold.png`, `silver.png`, `bronze.png`, `special.png`, `participant.png`.
3. Dari folder utama repo: `python tools/build_credentials.py ief2026 tools/private/master-ief2026.csv`
4. Cek lokal: `python -m http.server 8000` lalu buka `http://localhost:8000/verify/`
5. Unggah folder `verify/`, `data/`, dan `assets/badges/`.

## Aturan yang tidak boleh dilanggar
- Jangan pernah mengunggah `tools/private/`. CSV master berisi ID permanen; cadangkan di tempat pribadi.
- Repo harus privat sebelum data asli diunggah.
- `persetujuan` harus `ya` agar halaman dibuat.
- Satu baris = satu kredensial. Pemenang yang juga dapat badge peserta punya dua baris.
- Koreksi nama: ubah di CSV master (biarkan `credential_id`), jalankan ulang.

## Event baru
Salin `tools/events/ief2026.json`, ganti `code`, `prefix`, nama, tanggal, dan daftar predikat. Buat folder badge dengan nama `code` yang sama. Tidak perlu mengubah kode.

## Event yang sudah dikonfigurasi
- `ief2026` (terbit 24 Desember 2026)
- `nbpc2027` (terbit 24 Februari 2027). Satu peserta boleh punya sampai 3 karya: isi kolom opsional `judul_karya` agar kredensialnya bisa dibedakan.

## Kategori dan kuota
- IEF 2026: kolom `kategori` diisi `Pelajar` atau `Mahasiswa & Umum`. Juara dan finalis dihitung per kategori, jadi masing-masing punya Gold sendiri.
- NBPC 2027: satu kategori `Umum`, ditambah `Best High School Award` (maksimal 10 tim).
- Skrip menolak CSV yang kuotanya terlampaui.

## Gambar badge
Taruh PNG asli di `assets/badges/<code>/`. Versi ringan untuk tampilan dibuat otomatis di `web/` (butuh `pip install pillow`).
Ganti gambar: timpa PNG, jalankan `python tools/build_credentials.py <code> --badges-only`, lalu unggah.

## Catatan batch peserta IEF 2026
- Tier `participant` tidak masuk direktori publik dan halamannya `noindex`. Peserta memeriksa lewat ID di sertifikat.
- Di halaman peserta hanya tampil nama, kategori, tanggal terbit, dan ID. Nama tim dan instansi disembunyikan lewat `hide_fields` di `tools/events/ief2026.json` (hapus baris itu bila ingin menampilkannya).
- Tanggal terbit peserta 22 Desember 2026 (`issue_date` pada tier `participant`).
- Susulan atau revisi nama: tambahkan baris baru di bawah CSV master dengan `credential_id` lanjutan (mulai `IEF26-PART-1708`), jangan hapus baris lama, lalu jalankan ulang generator.
- Baris ganda (nama dan tim sama) diizinkan untuk tier peserta karena sertifikatnya sudah tercetak dengan ID masing-masing.
