const { randomBytes, scrypt, timingSafeEqual } = require("node:crypto");
const { promisify } = require("node:util");

const buatKunci = promisify(scrypt);
const opsi = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };

async function hashPassword(password) {
  const salt = randomBytes(16);
  const kunci = await buatKunci(password, salt, 64, opsi);
  return `scrypt-v1$${salt.toString("hex")}$${kunci.toString("hex")}`;
}

async function siapkanAdmin(db) {
  await db.query(`CREATE TABLE IF NOT EXISTS admin (
    nama text PRIMARY KEY CHECK (btrim(nama) <> ''),
    password text NOT NULL
  )`);
}

async function simpanAdmin(db, nama, password) {
  if (!nama.trim() || !password || password.length > 255)
    throw new Error("Isi nama dan password dengan benar.");
  const hash = await hashPassword(password);
  await db.query(
    "INSERT INTO admin (nama, password) VALUES ($1, $2) ON CONFLICT (nama) DO UPDATE SET password = EXCLUDED.password",
    [nama.trim(), hash],
  );
}

async function cekLogin(db, nama, password) {
  if (
    typeof nama !== "string" ||
    typeof password !== "string" ||
    !nama ||
    nama.includes("\0") ||
    !password ||
    password.length > 255
  )
    return false;
  const { rows } = await db.query("SELECT password FROM admin WHERE nama=$1", [
    nama,
  ]);
  const isi = /^scrypt-v1\$([a-f0-9]{32})\$([a-f0-9]{128})$/.exec(
    rows[0]?.password,
  );
  const salt = isi ? Buffer.from(isi[1], "hex") : Buffer.alloc(16);
  const kunci = await buatKunci(password, salt, 64, opsi);
  return Boolean(isi) && timingSafeEqual(kunci, Buffer.from(isi[2], "hex"));
}

module.exports = { siapkanAdmin, simpanAdmin, cekLogin };
