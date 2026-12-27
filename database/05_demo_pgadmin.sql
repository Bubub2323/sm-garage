-- SM Garage | Panduan demo PostgreSQL di pgAdmin
-- Untuk database baru, jalankan 00_website.sql, 01_skema.sql, lalu 02_data.sql sekali.
-- Jika ketujuh tabel beserta data demo sudah ada, langsung jalankan file ini.
-- Jika hanya ada lima tabel transaksi, lewati blok 06 dan 07.
-- Di Query Tool, pilih satu SELECT atau WITH hingga titik koma untuk melihat hasilnya.
-- Seluruh query aktif hanya membaca data. Contoh CREATE dan INSERT ada dalam komentar.
--
-- 01-05  Data pendukung nota N07 pada skema demo_smgarageid
-- 06-07  Akun dan katalog pada skema public, kosong pada instalasi baru
-- 08     Riwayat N07 diringkas menjadi satu baris dengan sisa Rp10.000.000
-- 09-10  Rekap per merek dan rekap dengan total sisa Rp25.000.000
-- 11-12  Pemeriksaan kolom dan aturan tabel
-- Nilai contoh mengacu pada data awal sebelum ada pembayaran tambahan.

-- 01  pelanggan
-- P02 adalah kode Budi. Nama boleh sama, tetapi setiap id_pelanggan harus unik.
/*
CREATE TABLE demo_smgarageid.pelanggan (
  id_pelanggan TEXT PRIMARY KEY,
  nama TEXT NOT NULL CHECK (btrim(nama) <> ''),
  kecamatan TEXT NOT NULL CHECK (btrim(kecamatan) <> '')
);

INSERT INTO demo_smgarageid.pelanggan
  (id_pelanggan, nama, kecamatan)
VALUES ('P02', 'Budi', 'Sukun');
*/
SELECT id_pelanggan, nama, kecamatan
FROM demo_smgarageid.pelanggan
WHERE id_pelanggan = 'P02';

-- 02  model
-- M07 berarti Mitsubishi L300 Pick Up. UNIQUE melindungi pasangan merek dan tipe.
/*
CREATE TABLE demo_smgarageid.model (
  id_model TEXT PRIMARY KEY,
  merek TEXT NOT NULL,
  tipe TEXT NOT NULL,
  UNIQUE (merek, tipe)
);

INSERT INTO demo_smgarageid.model (id_model, merek, tipe)
VALUES ('M07', 'Mitsubishi', 'L300 Pick Up');
*/
SELECT id_model, merek, tipe
FROM demo_smgarageid.model
WHERE id_model = 'M07';

-- 03  unit
-- U07 adalah satu kendaraan tahun 2021 yang memakai model M07.
/*
CREATE TABLE demo_smgarageid.unit (
  id_unit TEXT PRIMARY KEY,
  id_model TEXT NOT NULL
      REFERENCES demo_smgarageid.model(id_model),
  tahun SMALLINT NOT NULL CHECK (tahun BETWEEN 1886 AND 2100)
);

INSERT INTO demo_smgarageid.unit (id_unit, id_model, tahun)
VALUES ('U07', 'M07', 2021);
*/
SELECT id_unit, id_model, tahun
FROM demo_smgarageid.unit
WHERE id_model = 'M07';

-- 04  penjualan
-- N07 menghubungkan P02 dengan U07. UNIQUE pada id_unit mencegah penjualan ganda.
/*
CREATE TABLE demo_smgarageid.penjualan (
  nota TEXT PRIMARY KEY,
  tanggal DATE NOT NULL DEFAULT CURRENT_DATE,
  id_pelanggan TEXT NOT NULL
      REFERENCES demo_smgarageid.pelanggan(id_pelanggan),
  id_unit TEXT NOT NULL UNIQUE
      REFERENCES demo_smgarageid.unit(id_unit),
  harga BIGINT NOT NULL CHECK (harga > 0)
);

INSERT INTO demo_smgarageid.penjualan
  (nota, tanggal, id_pelanggan, id_unit, harga)
VALUES ('N07', '2026-11-19', 'P02', 'U07', 158000000);
*/
SELECT nota, tanggal, id_pelanggan, id_unit, harga
FROM demo_smgarageid.penjualan
WHERE nota = 'N07';

-- 05  pembayaran
-- Dua setoran N07 memakai nomor urut berbeda. Kunci utama terdiri dari nota dan urutan.
/*
CREATE TABLE demo_smgarageid.pembayaran (
  nota TEXT
      REFERENCES demo_smgarageid.penjualan(nota),
  urutan INTEGER CHECK (urutan > 0),
  tanggal DATE NOT NULL DEFAULT CURRENT_DATE,
  jumlah BIGINT NOT NULL CHECK (jumlah > 0),
  PRIMARY KEY (nota, urutan)
);

INSERT INTO demo_smgarageid.pembayaran
  (nota, urutan, tanggal, jumlah)
VALUES ('N07', 1, '2026-11-19', 100000000),
       ('N07', 2, '2026-11-25',  48000000);
*/
SELECT nota, urutan, tanggal, jumlah
FROM demo_smgarageid.pembayaran
WHERE nota = 'N07'
ORDER BY urutan;

-- 06  admin
-- Hanya hitung akun. Kolom password menyimpan hash dan tidak perlu ditampilkan.
/*
CREATE TABLE public.admin (
  nama TEXT PRIMARY KEY CHECK (btrim(nama) <> ''),
  password TEXT NOT NULL
);
*/
SELECT COUNT(*) AS jumlah_akun
FROM public.admin;

-- 07  mobil
-- Katalog website terpisah dari tabel unit. Tampilkan status foto tanpa mengambil file.
/*
CREATE TABLE public.mobil (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  merek VARCHAR(50) NOT NULL,
  model VARCHAR(100) NOT NULL,
  tahun SMALLINT NOT NULL CHECK (tahun >= 1886),
  kilometer INTEGER NOT NULL CHECK (kilometer >= 0),
  transmisi VARCHAR(20) NOT NULL,
  bahan_bakar VARCHAR(20) NOT NULL,
  harga NUMERIC(15,2) NOT NULL CHECK (harga > 0),
  lokasi VARCHAR(100) NOT NULL,
  deskripsi TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'tersedia'
    CHECK (status IN ('tersedia', 'terjual')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  foto BYTEA,
  warna VARCHAR(7),
  whatsapp VARCHAR(15)
);
*/
SELECT id, merek, model, tahun, harga, status,
       foto IS NOT NULL AS ada_foto
FROM public.mobil
ORDER BY (status = 'tersedia') DESC, id DESC;

-- 08  Telusuri satu transaksi melalui kelima tabel (tambahan untuk demo).
-- Harga nota diambil sekali. SUM hanya menjumlahkan setoran.
SELECT p.nota, c.nama, m.merek, m.tipe, u.tahun,
       p.harga, COALESCE(SUM(b.jumlah), 0) AS diterima,
       p.harga - COALESCE(SUM(b.jumlah), 0) AS sisa
FROM demo_smgarageid.penjualan p
JOIN demo_smgarageid.pelanggan c USING (id_pelanggan)
JOIN demo_smgarageid.unit u USING (id_unit)
JOIN demo_smgarageid.model m USING (id_model)
LEFT JOIN demo_smgarageid.pembayaran b USING (nota)
WHERE p.nota = 'N07'
GROUP BY p.nota, c.nama, m.merek, m.tipe, u.tahun, p.harga;

-- 09  Rekap persis seperti halaman 15. Hasilnya empat merek.
-- Baris 1-7 menghitung setoran per nota sebelum harga dijumlahkan per merek.
-- LEFT JOIN mempertahankan nota tanpa pembayaran, COALESCE mengganti NULL dengan 0.
WITH setoran AS (
    SELECT
        nota,
        SUM(jumlah) AS masuk
    FROM demo_smgarageid.pembayaran
    GROUP BY nota
)
SELECT
    m.merek,
    COUNT(*) AS unit,
    SUM(p.harga) AS nilai,
    SUM(COALESCE(s.masuk, 0)) AS diterima,
    SUM(p.harga - COALESCE(s.masuk, 0)) AS sisa
FROM demo_smgarageid.penjualan p
JOIN demo_smgarageid.unit u USING (id_unit)
JOIN demo_smgarageid.model m USING (id_model)
LEFT JOIN setoran s USING (nota)
GROUP BY m.merek
ORDER BY sisa DESC, m.merek;

-- 10  Tambahan untuk menghasilkan baris Total seperti tabel halaman 16.
-- ROLLUP menambah satu total keseluruhan. GROUPING membedakan total dari merek.
WITH setoran AS (
    SELECT
        nota,
        SUM(jumlah) AS masuk
    FROM demo_smgarageid.pembayaran
    GROUP BY nota
)
SELECT
    CASE WHEN GROUPING(m.merek) = 1 THEN 'Total'
         ELSE m.merek END AS merek,
    COUNT(*) AS unit,
    SUM(p.harga) AS nilai,
    SUM(COALESCE(s.masuk, 0)) AS diterima,
    SUM(p.harga - COALESCE(s.masuk, 0)) AS sisa
FROM demo_smgarageid.penjualan p
JOIN demo_smgarageid.unit u USING (id_unit)
JOIN demo_smgarageid.model m USING (id_model)
LEFT JOIN setoran s USING (nota)
GROUP BY ROLLUP (m.merek)
ORDER BY GROUPING(m.merek), sisa DESC, m.merek;

-- 11  Cek jumlah kolom dan schema, tanpa melihat isi data admin.
SELECT table_schema, table_name, COUNT(*) AS jumlah_kolom
FROM information_schema.columns
WHERE (table_schema = 'demo_smgarageid'
       AND table_name IN ('pelanggan','model','unit','penjualan','pembayaran'))
   OR (table_schema = 'public' AND table_name IN ('admin','mobil'))
GROUP BY table_schema, table_name
ORDER BY table_schema, table_name;

-- 12  Lihat kunci dan batasan yang terpasang di PostgreSQL.
SELECT n.nspname AS skema, t.relname AS tabel,
       pg_get_constraintdef(k.oid) AS aturan
FROM pg_constraint k
JOIN pg_class t ON t.oid = k.conrelid
JOIN pg_namespace n ON n.oid = t.relnamespace
WHERE k.contype IN ('p','f','u','c')
  AND ((n.nspname = 'demo_smgarageid'
        AND t.relname IN ('pelanggan','model','unit','penjualan','pembayaran'))
    OR (n.nspname = 'public' AND t.relname IN ('admin','mobil')))
ORDER BY skema, tabel, aturan;
