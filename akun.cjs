const { createInterface } = require("node:readline/promises");
const { Writable } = require("node:stream");
const { Client } = require("pg");
const { siapkanAdmin, simpanAdmin } = require("./admin.cjs");
require("dotenv").config({ quiet: true });

async function aturAkun() {
  const input = process.stdin;
  if (!input.isTTY) throw new Error("Jalankan dari terminal interaktif.");
  let rahasia = false;
  const output = new Writable({
    write(chunk, encoding, selesai) {
      if (!rahasia) process.stdout.write(chunk);
      selesai();
    },
  });
  const rl = createInterface({ input, output, terminal: true, historySize: 0 });
  let nama, password;
  try {
    nama =
      (
        await rl.question("Nama akun yang akan dibuat atau diubah [admin] ")
      ).trim() || "admin";
    rahasia = true;
    process.stdout.write("Password baru (tidak ditampilkan) ");
    password = await rl.question("");
    process.stdout.write("\nUlangi password ");
    const ulang = await rl.question("");
    process.stdout.write("\n");
    if (password !== ulang) throw new Error("Kedua password tidak sama.");
    if (password.length < 8 || password.length > 255)
      throw new Error("Gunakan 8 sampai 255 karakter.");
  } finally {
    rl.close();
  }

  const db = new Client({ connectionTimeoutMillis: 5000 });
  await db.connect();
  try {
    await siapkanAdmin(db);
    await simpanAdmin(db, nama, password);
    console.log("Akun berhasil disimpan di PostgreSQL.");
  } finally {
    await db.end();
  }
}

aturAkun().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
