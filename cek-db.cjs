require("dotenv").config();
const { Pool } = require("pg");

const pool = new Pool({
  connectionTimeoutMillis: 5000,
});

async function cekDatabase() {
  try {
    const hasil = await pool.query(
      "SELECT current_database() AS database"
    );
    console.log("Berhasil terhubung:", hasil.rows[0].database);
  } catch (error) {
    console.error("Koneksi gagal:", error.message);
  } finally {
    await pool.end();
  }
}

cekDatabase();