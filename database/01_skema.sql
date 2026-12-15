-- Jalankan sekali pada schema baru. Semua nama tabel mengacu ke schema demo.
BEGIN;
CREATE SCHEMA demo_smgarageid;
SET LOCAL search_path = demo_smgarageid;

CREATE TABLE pelanggan (
  id_pelanggan text PRIMARY KEY,
  nama text NOT NULL CHECK (btrim(nama) <> ''),
  kecamatan text NOT NULL CHECK (btrim(kecamatan) <> '')
);

CREATE TABLE model (
  id_model text PRIMARY KEY,
  merek text NOT NULL,
  tipe text NOT NULL,
  UNIQUE (merek, tipe)
);

CREATE TABLE unit (
  id_unit text PRIMARY KEY,
  id_model text NOT NULL REFERENCES model(id_model),
  tahun smallint NOT NULL CHECK (tahun BETWEEN 1886 AND 2100)
);

CREATE TABLE penjualan (
  nota text PRIMARY KEY,
  tanggal date NOT NULL DEFAULT CURRENT_DATE,
  id_pelanggan text NOT NULL REFERENCES pelanggan(id_pelanggan),
  id_unit text NOT NULL UNIQUE REFERENCES unit(id_unit),
  harga bigint NOT NULL CHECK (harga > 0)
);

CREATE TABLE pembayaran (
  nota text REFERENCES penjualan(nota),
  urutan integer CHECK (urutan > 0),
  tanggal date NOT NULL DEFAULT CURRENT_DATE,
  jumlah bigint NOT NULL CHECK (jumlah > 0),
  PRIMARY KEY (nota, urutan)
);
COMMIT;
