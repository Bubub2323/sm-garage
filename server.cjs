const path = require("node:path");

require("dotenv").config({
  path: path.join(__dirname, ".env"),
});

const express = require("express");
const { Pool } = require("pg");

const app = express();
const pool = new Pool({
  connectionTimeoutMillis: 5000,
});

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.static(path.join(__dirname, "public")));
app.use(express.urlencoded({ extended: false }));

pool.on("error", (error) => {
  console.error("Error database:", error.message);
});

app.get("/", async (req, res) => {
  try {
    const hasil = await pool.query(
      "SELECT * FROM mobil ORDER BY id DESC"
    );

    res.render("index", {
      daftarMobil: hasil.rows,
    });
  } catch (error) {
    console.error(error);
    res.status(500).send("Gagal memuat daftar mobil.");
  }
});

app.listen(3000, "127.0.0.1", () => {
  console.log("Website aktif: http://127.0.0.1:3000");
});