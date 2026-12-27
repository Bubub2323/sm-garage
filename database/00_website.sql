-- SM Garage | Struktur tabel website
-- Jalankan sekali di database PostgreSQL baru untuk menyiapkan tabel website.
-- Kedua tabel dibuat kosong. Data contoh penjualan ada di 02_data.sql.
-- Jika kedua tabel sudah tersedia, lewati berkas ini.

BEGIN;

CREATE TABLE public.admin (
  nama TEXT PRIMARY KEY CHECK (btrim(nama) <> ''),
  password TEXT NOT NULL
);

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

COMMIT;
