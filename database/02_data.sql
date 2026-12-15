-- Contoh sintetis dari unf.json. Jalankan sekali setelah 01_skema.sql.
BEGIN;
INSERT INTO demo_smgarageid.pelanggan (id_pelanggan, nama, kecamatan) VALUES
  ('P01', 'Rina', 'Klojen'),
  ('P02', 'Budi', 'Sukun'),
  ('P03', 'Arif', 'Blimbing'),
  ('P04', 'Dewi', 'Lowokwaru'),
  ('P05', 'Yoga', 'Kedungkandang'),
  ('P06', 'Sari', 'Sukun'),
  ('P07', 'Agus', 'Klojen'),
  ('P08', 'Fitri', 'Blimbing');

INSERT INTO demo_smgarageid.model (id_model, merek, tipe) VALUES
  ('M01', 'Toyota', 'Avanza'),
  ('M02', 'Daihatsu', 'Gran Max Pick Up'),
  ('M03', 'Toyota', 'New Kijang Krista'),
  ('M04', 'Honda', 'Brio RS'),
  ('M05', 'Toyota', 'Innova Reborn'),
  ('M06', 'Mitsubishi', 'Xpander Ultimate'),
  ('M07', 'Mitsubishi', 'L300 Pick Up'),
  ('M08', 'Toyota', 'Fortuner VRZ');

INSERT INTO demo_smgarageid.unit (id_unit, id_model, tahun) VALUES
  ('U01', 'M01', 2020),
  ('U02', 'M02', 2022),
  ('U03', 'M03', 2002),
  ('U04', 'M04', 2022),
  ('U05', 'M05', 2021),
  ('U06', 'M06', 2023),
  ('U07', 'M07', 2021),
  ('U08', 'M08', 2021),
  ('U09', 'M01', 2019);

INSERT INTO demo_smgarageid.penjualan (nota, tanggal, id_pelanggan, id_unit, harga) VALUES
  ('N01', '2026-11-02', 'P01', 'U01', 180000000),
  ('N02', '2026-11-05', 'P02', 'U02', 103000000),
  ('N03', '2026-11-07', 'P03', 'U03', 87000000),
  ('N04', '2026-11-10', 'P04', 'U04', 169000000),
  ('N05', '2026-11-12', 'P05', 'U05', 319000000),
  ('N06', '2026-11-15', 'P06', 'U06', 244000000),
  ('N07', '2026-11-19', 'P02', 'U07', 158000000),
  ('N08', '2026-11-23', 'P07', 'U08', 389000000),
  ('N09', '2026-11-28', 'P08', 'U09', 165000000);

INSERT INTO demo_smgarageid.pembayaran (nota, urutan, tanggal, jumlah) VALUES
  ('N01', 1, '2026-11-02', 30000000),
  ('N01', 2, '2026-11-05', 150000000),
  ('N02', 1, '2026-11-05', 103000000),
  ('N03', 1, '2026-11-07', 7000000),
  ('N03', 2, '2026-11-09', 80000000),
  ('N04', 1, '2026-11-10', 169000000),
  ('N05', 1, '2026-11-12', 50000000),
  ('N05', 2, '2026-11-16', 269000000),
  ('N06', 1, '2026-11-15', 244000000),
  ('N07', 1, '2026-11-19', 100000000),
  ('N07', 2, '2026-11-25', 48000000),
  ('N08', 1, '2026-11-23', 389000000),
  ('N09', 1, '2026-11-28', 150000000);

COMMIT;
