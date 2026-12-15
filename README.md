# smgarageid

Katalog dan panel pengelolaan mobil lokal dengan Express, EJS, dan PostgreSQL.

## Menjalankan

Gunakan Node.js 22 atau lebih baru. Project ini memakai tabel PostgreSQL `public.mobil` yang sudah ada dan konfigurasi `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, dan `PGPASSWORD` di `.env`.

```sh
npm ci
npm start
```

Buka [katalog](http://127.0.0.1:3000/) atau [admin](http://127.0.0.1:3000/admin). Setelah dependensi terpasang, cukup jalankan `npm start` untuk menyalakan ulang server. Port bisa diatur melalui `PORT`.

Saat mulai, server menambahkan kolom opsional `foto` (bytea), `warna` (varchar 7), dan `whatsapp` (varchar 15) jika belum ada. Koneksi perlu hak untuk mengubah tabel. Server tidak mengisi data contoh.

## Akun dan katalog

- Login memakai tabel `public.admin`. Kolom `nama` adalah kunci utama dan `password` berisi hash scrypt beserta salt. Jangan isi kolom itu dengan password biasa.
- Halaman pembeli tidak menampilkan tautan pengelola. Buka [login pengelola](http://127.0.0.1:3000/admin/login) melalui alamat langsung.
- Server membuat tabel kosong jika belum ada. Semua akun disimpan di PostgreSQL. Untuk membuat akun atau mengganti password, jalankan `npm run admin` di terminal project. Masukkan nama akun (tekan Enter untuk `admin`), lalu ketik password baru dua kali. Karakter password tidak ditampilkan. Jika nama sudah ada, perintah ini mengganti password akun tersebut. Tidak perlu memulai ulang server.
- Sesi login disimpan di memori dan berakhir saat server dimulai ulang.
- Buka **Admin → Tambah mobil** atau **Edit**. Foto JPG, PNG, atau WebP hingga 5 MB disimpan di PostgreSQL. Biarkan input foto kosong saat mengedit untuk mempertahankan foto yang ada.
- `npm run contoh` menambahkan tujuh mobil contoh ke PostgreSQL. Perintah ini melewati kombinasi merek, model, dan tahun yang sudah ada. Jalankan hanya untuk mengisi atau memulihkan data contoh. Mobil yang dihapus lewat Admin tidak kembali saat server dijalankan ulang.
- Avanza 2020 dan tujuh model contoh memakai gambar bawaan jika foto belum diunggah. Gambar mengikuti merek, model, dan tahun di `koleksi.cjs`. Foto yang diunggah lewat Admin selalu diutamakan.
- Nama, Instagram, nomor WhatsApp, dan lokasi awal diatur di `toko.cjs`. Semua mobil tersedia memakai nomor toko kecuali admin mengisi nomor khusus pada mobil tersebut.
- Carousel menampilkan hingga delapan mobil, mendahulukan yang tersedia lalu ID terbaru. Semua mobil tetap bisa ditemukan di katalog.
- **Hapus** menghapus baris beserta fotonya setelah konfirmasi.

## Demo penjualan

Jalankan `npm run demo` satu kali untuk membuat schema `demo_smgarageid` di database yang sama. Perintah ini memerlukan izin CREATE pada database. Jika schema sudah ada, isinya tetap utuh. Server tidak memasang ulang data saat dinyalakan.

Login di `/admin` lalu pilih **Penjualan dan pembayaran (demo)**. Sembilan nota fiktif ini tidak mengubah stok `public.mobil`. Pilih N07 untuk melihat setoran Budi. **Coba tanpa menyimpan** membatalkan transaksi dengan ROLLBACK. **Simpan pembayaran** mengubah saldo demo secara permanen.

Di pgAdmin, jalankan [rekap per merek](database/03_rekap.sql) atau [latihan pelunasan](database/04_latihan.sql). File [data mentah](database/unf.json) dan [diagram relasi](database/ERD.png) menunjukkan asal data dan susunan tabel.

## Pengujian

`npm test` menguji validasi, autentikasi, unggah, CRUD, rekap dan pembayaran. Tes integrasi memakai tabel sementara untuk admin dan mobil serta schema pengujian berisi data sintetis yang dibersihkan setelah tes. Akun PostgreSQL memerlukan izin membuat tabel sementara dan schema.

## Penggunaan lokal

Server hanya mendengarkan di 127.0.0.1. Jangan bagikan file konfigurasi yang berisi kredensial. File `.env` lama sudah tercatat di Git sebelum integrasi ini. Jika pernah dibagikan, ganti kredensial database dan keluarkan file itu dari pelacakan Git sebelum publikasi lebih lanjut.
