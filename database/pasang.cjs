const { Client } = require("pg");
const { readFileSync } = require("node:fs");
const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, "../.env"), quiet: true });

async function pasang() {
  const db = new Client({ connectionTimeoutMillis: 5000 });
  await db.connect();
  try {
    const { rows } = await db.query("SELECT to_regnamespace('demo_smgarageid') AS skema");
    if (rows[0].skema) {
      console.log("Schema demo_smgarageid sudah ada. Data dibiarkan utuh.");
      return;
    }
    // Jalankan DDL dan data sebagai satu transaksi. File mandiri untuk pgAdmin
    // masing-masing sudah dibungkus BEGIN dan COMMIT.
    await db.query("BEGIN");
    for (const nama of ["01_skema.sql", "02_data.sql"]) {
      const sql = readFileSync(path.join(__dirname, nama), "utf8");
      await db.query(sql.replace(/^BEGIN;$/m, "").replace(/^COMMIT;$/m, ""));
    }
    await db.query("COMMIT");
    console.log("Schema demo_smgarageid siap. Buka /admin/penjualan.");
  } catch (err) {
    await db.query("ROLLBACK");
    throw err;
  } finally {
    await db.end();
  }
}
pasang().catch((err) => {
  console.error("Pemasangan gagal.", err.code, err.message);
  process.exitCode = 1;
});
