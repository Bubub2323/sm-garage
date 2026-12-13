const { contoh, kunci } = require("./koleksi.cjs");
const { simpan } = require("./mobil.cjs");

async function tambahContoh(db) {
  await db.query("BEGIN");
  try {
    await db.query("LOCK TABLE mobil IN SHARE ROW EXCLUSIVE MODE");
    const { rows } = await db.query("SELECT merek, model, tahun FROM mobil");
    const sudahAda = new Set(rows.map(kunci));
    let jumlah = 0;
    for (const m of [...contoh].reverse()) {
      if (sudahAda.has(kunci(m))) continue;
      await simpan(db, null, {
        ...m,
        status: "tersedia",
        deskripsi:
          m.deskripsi +
          "\n\nData contoh. Harga dan jarak tempuh hanya untuk demonstrasi.",
      });
      jumlah++;
    }
    await db.query("COMMIT");
    return jumlah;
  } catch (err) {
    await db.query("ROLLBACK");
    throw err;
  }
}

module.exports = { tambahContoh };

if (require.main === module) {
  require("dotenv").config({ quiet: true });
  const db = new (require("pg").Client)({ connectionTimeoutMillis: 5000 });
  db.connect()
    .then(() => tambahContoh(db))
    .then((n) => console.log(`${n} mobil contoh ditambahkan.`))
    .catch((err) => {
      console.error("Gagal menambah contoh", err.code, err.message);
      process.exitCode = 1;
    })
    .finally(() => db.end());
}
