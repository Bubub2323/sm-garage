const { ilustrasiUntuk } = require("./koleksi.cjs");
const warnaAwal = "#782956";
const polaWarna = /^#[0-9a-f]{6}$/i;
const kolom = `id, merek, model, tahun, kilometer, transmisi, bahan_bakar, harga,
  lokasi, deskripsi, status, warna, whatsapp, foto IS NOT NULL AS ada_foto`;

async function siapkanTabel(db) {
  await db.query(`ALTER TABLE mobil
    ADD COLUMN IF NOT EXISTS foto bytea,
    ADD COLUMN IF NOT EXISTS warna varchar(7),
    ADD COLUMN IF NOT EXISTS whatsapp varchar(15)`);
}

function tampilkan(mobil) {
  const nama = [mobil.merek, mobil.model].join(" ").trim();
  const ilustrasi = !mobil.ada_foto && ilustrasiUntuk(mobil);
  return {
    ...mobil,
    nama,
    ilustrasi: Boolean(ilustrasi),
    harga: Number(mobil.harga),
    warna: polaWarna.test(mobil.warna) ? mobil.warna : warnaAwal,
    gambar: mobil.ada_foto
      ? `/mobil/${mobil.id}/foto`
      : ilustrasi || "/kosong.svg",
  };
}

async function daftar(db) {
  const hasil = await db.query(
    `SELECT ${kolom} FROM mobil ORDER BY (status='tersedia') DESC, id DESC`,
  );
  return hasil.rows.map(tampilkan);
}

async function cari(db, id) {
  const hasil = await db.query(`SELECT ${kolom} FROM mobil WHERE id = $1`, [
    id,
  ]);
  return hasil.rows.length ? tampilkan(hasil.rows[0]) : null;
}

function tipeFoto(data) {
  if (!data) return null;
  if (data.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")))
    return "image/png";
  if (data.subarray(0, 3).equals(Buffer.from("ffd8ff", "hex")))
    return "image/jpeg";
  if (
    data.toString("ascii", 0, 4) === "RIFF" &&
    data.toString("ascii", 8, 12) === "WEBP"
  )
    return "image/webp";
  return null;
}

function validasi(body) {
  const batas = {
    merek: 50,
    model: 100,
    lokasi: 100,
    transmisi: 20,
    bahan_bakar: 20,
    deskripsi: 5000,
  };
  const nilai = {};
  for (const key of [
    ...Object.keys(batas),
    "tahun",
    "kilometer",
    "harga",
    "warna",
    "status",
    "whatsapp",
  ]) {
    nilai[key] = typeof body[key] === "string" ? body[key].trim() : "";
  }
  const masalah = [];
  for (const [key, max] of Object.entries(batas)) {
    if (
      (!nilai[key] && key !== "deskripsi") ||
      nilai[key].length > max ||
      nilai[key].includes("\0")
    ) {
      masalah.push(
        `Periksa ${key.replace("_", " ")} (maksimal ${max} karakter).`,
      );
    }
  }
  const tahunMaks = new Date().getFullYear() + 1;
  if (
    !/^\d{4}$/.test(nilai.tahun) ||
    nilai.tahun < 1886 ||
    nilai.tahun > tahunMaks
  )
    masalah.push(`Tahun harus antara 1886 dan ${tahunMaks}.`);
  if (!/^\d{1,10}$/.test(nilai.kilometer) || nilai.kilometer > 2147483647)
    masalah.push("Kilometer harus bilangan bulat dari 0 sampai 2.147.483.647.");
  if (!/^\d{1,13}(\.\d{1,2})?$/.test(nilai.harga) || nilai.harga <= 0)
    masalah.push("Periksa harga. Gunakan angka positif tanpa pemisah ribuan.");
  if (!["tersedia", "terjual"].includes(nilai.status))
    masalah.push("Pilih status tersedia atau terjual.");
  if (!polaWarna.test(nilai.warna)) masalah.push("Pilih warna gradasi.");
  nilai.whatsapp = nilai.whatsapp
    .replace(/[\s()+-]/g, "")
    .replace(/^08/, "628");
  if (nilai.whatsapp && !/^[1-9]\d{7,14}$/.test(nilai.whatsapp))
    masalah.push("Periksa nomor WhatsApp, misalnya 6281234567890.");
  return { nilai, masalah };
}

async function simpan(db, id, mobil, foto) {
  const params = [
    mobil.merek,
    mobil.model,
    mobil.tahun,
    mobil.kilometer,
    mobil.transmisi,
    mobil.bahan_bakar,
    mobil.harga,
    mobil.lokasi,
    mobil.deskripsi || null,
    mobil.status,
    mobil.warna,
    mobil.whatsapp || null,
    foto || null,
  ];
  if (!id) {
    return db.query(
      `INSERT INTO mobil
      (merek, model, tahun, kilometer, transmisi, bahan_bakar, harga, lokasi, deskripsi, status, warna, whatsapp, foto)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      params,
    );
  }
  return db.query(
    `UPDATE mobil SET merek=$1, model=$2, tahun=$3, kilometer=$4, transmisi=$5,
    bahan_bakar=$6, harga=$7, lokasi=$8, deskripsi=$9, status=$10, warna=$11, whatsapp=$12,
    foto=COALESCE($13,foto) WHERE id=$14`,
    [...params, id],
  );
}

module.exports = {
  siapkanTabel,
  daftar,
  cari,
  simpan,
  validasi,
  tipeFoto,
  warnaAwal,
};
