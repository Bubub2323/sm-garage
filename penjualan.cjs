const { readFileSync } = require("node:fs");
const path = require("node:path");
const rekap = readFileSync(path.join(__dirname, "database/03_rekap.sql"), "utf8");
const daftar = `
  SELECT p.nota, to_char(p.tanggal,'DD/MM/YYYY') AS tanggal, c.nama,
         m.merek, m.tipe, u.tahun, p.harga,
         p.harga - COALESCE(SUM(b.jumlah),0) AS sisa,
         COALESCE(MAX(b.urutan),0) + 1 AS berikut,
         json_agg(json_build_object('tanggal',to_char(b.tanggal,'DD/MM/YYYY'),
                  'jumlah',b.jumlah) ORDER BY b.urutan)
                  FILTER (WHERE b.urutan IS NOT NULL) AS riwayat
  FROM demo_smgarageid.penjualan p
  JOIN demo_smgarageid.pelanggan c USING (id_pelanggan)
  JOIN demo_smgarageid.unit u USING (id_unit)
  JOIN demo_smgarageid.model m USING (id_model)
  LEFT JOIN demo_smgarageid.pembayaran b USING (nota)
  GROUP BY p.nota, c.nama, m.merek, m.tipe, u.tahun
  ORDER BY (p.harga > COALESCE(SUM(b.jumlah),0)) DESC, p.nota`;

async function catat(pool, nota, input) {
  const jumlah = Number(input.jumlah);
  if (!/^\d{1,15}$/.test(input.jumlah) || !Number.isSafeInteger(jumlah) || jumlah <= 0)
    return "Masukkan nominal rupiah bulat yang lebih besar dari nol.";
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    // Serialisasi pembayaran pada nota yang sama, lalu baca saldo terbaru.
    const kunci = await db.query(
      "SELECT harga FROM demo_smgarageid.penjualan WHERE nota=$1 FOR UPDATE", [nota]);
    if (!kunci.rowCount) {
      await db.query("ROLLBACK");
      return "Nota tidak ditemukan.";
    }
    const { rows: [saldo] } = await db.query(
      `SELECT COALESCE(MAX(urutan),0)+1 AS berikut, $2::bigint-COALESCE(SUM(jumlah),0) AS sisa
       FROM demo_smgarageid.pembayaran WHERE nota=$1`, [nota, kunci.rows[0].harga]);
    if (String(saldo.berikut) !== input.urutan || jumlah > Number(saldo.sisa)) {
      await db.query("ROLLBACK");
      return "Saldo berubah atau nominal melebihi sisa tagihan. Periksa kembali nota.";
    }
    await db.query(
      "INSERT INTO demo_smgarageid.pembayaran (nota, urutan, jumlah) VALUES ($1,$2,$3)",
      [nota, saldo.berikut, jumlah]);
    const latihan = input.aksi === "latihan";
    const sisa = (Number(saldo.sisa) - jumlah).toLocaleString("id-ID");
    await db.query(latihan ? "ROLLBACK" : "COMMIT");
    return latihan
      ? `Latihan ${nota} berhasil. Sisa setelah pembayaran Rp${sisa}. ROLLBACK mengembalikan data awal.`
      : `Pembayaran ${nota} tersimpan. Sisa Rp${sisa}.`;
  } catch (err) {
    await db.query("ROLLBACK");
    throw err;
  } finally {
    db.release();
  }
}

module.exports = function pasangPenjualan(app, db, cekToken) {
  const url = "/admin/penjualan";
  app.get(url, async (req, res) => {
    const { rows: [cek] } = await db.query("SELECT to_regclass('demo_smgarageid.penjualan') AS tabel");
    if (!cek.tabel) return res.status(503).render("error", {
      status: 503, pesan: "Jalankan npm run demo di terminal project untuk memasang tabel penjualan."
    });
    const pesan = req.session.hasil;
    delete req.session.hasil;
    const hasil = await db.query(daftar + ";\n" + rekap);
    res.render("admin/penjualan", { nota: hasil[0].rows, merek: hasil[1].rows, pesan });
  });
  app.post(url + "/:nota/bayar", cekToken, async (req, res) => {
    if (!["latihan", "simpan"].includes(req.body.aksi)) return res.sendStatus(400);
    req.session.hasil = await catat(db, req.params.nota, req.body);
    res.redirect(303, url);
  });
};
module.exports.catat = catat;
