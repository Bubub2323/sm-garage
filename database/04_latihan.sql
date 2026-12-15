-- Contoh di pgAdmin. Jalankan seluruh berkas, termasuk ROLLBACK.
BEGIN;
SET LOCAL search_path = demo_smgarageid;
-- Kunci nota selama latihan. Lewati nota yang sudah lunas.
SELECT nota FROM penjualan WHERE nota = 'N07' FOR UPDATE;
INSERT INTO pembayaran (nota, urutan, jumlah)
SELECT p.nota, COALESCE(MAX(b.urutan), 0) + 1, p.harga - COALESCE(SUM(b.jumlah), 0)
FROM penjualan p LEFT JOIN pembayaran b USING (nota)
WHERE p.nota = 'N07'
GROUP BY p.nota
HAVING p.harga > COALESCE(SUM(b.jumlah), 0);
SELECT p.nota, p.harga, SUM(b.jumlah) AS diterima, p.harga - SUM(b.jumlah) AS sisa
FROM penjualan p JOIN pembayaran b USING (nota)
WHERE p.nota = 'N07'
GROUP BY p.nota;
ROLLBACK;
