-- Hitung setoran per nota sebelum menjumlahkan harga per merek.
WITH setoran AS (
  SELECT nota, SUM(jumlah) AS masuk
  FROM demo_smgarageid.pembayaran
  GROUP BY nota
)
SELECT m.merek, COUNT(*) AS unit,
       SUM(p.harga) AS nilai,
       SUM(COALESCE(s.masuk, 0)) AS diterima,
       SUM(p.harga - COALESCE(s.masuk, 0)) AS sisa
FROM demo_smgarageid.penjualan p
JOIN demo_smgarageid.unit u USING (id_unit)
JOIN demo_smgarageid.model m USING (id_model)
LEFT JOIN setoran s USING (nota)
GROUP BY m.merek
ORDER BY sisa DESC, m.merek;
