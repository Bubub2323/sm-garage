const test = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { randomBytes } = require("node:crypto");
const { Client } = require("pg");
const { buatApp } = require("../server.cjs");
const { siapkanAdmin, simpanAdmin, cekLogin } = require("../admin.cjs");
const { siapkanTabel, validasi } = require("../mobil.cjs");
require("dotenv").config({ quiet: true });

const data = {
  merek: "Daihatsu",
  model: "Xenia",
  tahun: "2022",
  harga: "189000000",
  kilometer: "0",
  transmisi: "Manual",
  bahan_bakar: "Bensin",
  status: "tersedia",
  lokasi: "Bandung",
  warna: "#253958",
  deskripsi: "<contoh>",
  whatsapp: "0812-3456-7890",
};

test("Validasi input mobil dan normalisasi WhatsApp", () => {
  assert.deepEqual(validasi(data).masalah, []);
  assert.equal(validasi(data).nilai.whatsapp, "6281234567890");
  for (const [k, v] of Object.entries({
    merek: " ",
    model: "x".repeat(101),
    tahun: "1800",
    kilometer: "-1",
    harga: "10000000000000",
    warna: "red",
    status: "tidak ada",
    whatsapp: "huruf",
  })) {
    assert.ok(validasi({ ...data, [k]: v }).masalah.length, k);
  }
});

test("Katalog, login, upload dan CRUD dengan tabel PostgreSQL sementara", async (t) => {
  const db = new Client({ connectionTimeoutMillis: 5000 });
  await db.connect();
  t.after(() => db.end());
  await db.query("CREATE TEMP TABLE mobil (LIKE public.mobil INCLUDING ALL)");
  // Jangan pernah jalankan permintaan aplikasi terhadap tabel asli.
  await db.query("SET search_path TO pg_temp");
  await siapkanTabel(db);
  const admin = { username: "test", password: randomBytes(18).toString("hex") };
  await siapkanAdmin(db);
  assert.equal((await db.query("SELECT * FROM admin")).rowCount, 0);
  await simpanAdmin(db, admin.username, admin.password);
  await siapkanAdmin(db);
  const akun = await db.query("SELECT * FROM admin");
  assert.deepEqual(
    akun.fields.map((f) => f.name),
    ["nama", "password"],
  );
  assert.equal(akun.rows[0].nama, admin.username);
  assert.notEqual(akun.rows[0].password, admin.password);
  const server = buatApp(db).listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const url = "http://127.0.0.1:" + server.address().port;
  let cookie;
  async function request(path, status, body) {
    const res = await fetch(url + path, {
      method: body ? "POST" : "GET",
      body,
      redirect: "manual",
      headers: cookie ? { cookie } : {},
    });
    cookie = res.headers.get("set-cookie")?.split(";")[0] ?? cookie;
    assert.equal(res.status, status, path);
    return res;
  }
  const html = async (path) => (await request(path, 200)).text();
  const csrf = async (path) =>
    (await html(path)).match(/name="_csrf" value="([^"]+)"/)[1];
  assert.match(await html("/"), /Belum ada mobil dalam katalog/);
  assert.equal(
    (await request("/admin", 303)).headers.get("location"),
    "/admin/login",
  );
  const login = "/admin/login",
    tambah = "/admin/mobil/tambah";
  await request(tambah, 303, new FormData());
  const token = await csrf(login);
  await request(login, 403, new URLSearchParams(admin));
  await request(
    login,
    401,
    new URLSearchParams({ ...admin, password: "salah", _csrf: token }),
  );
  await request(login, 303, new URLSearchParams({ ...admin, _csrf: token }));
  const _csrf = await csrf(tambah);
  assert.match(await html(tambah), /name="lokasi" value="Malang"/);
  assert.notEqual(_csrf, token);
  function form(changes = {}, foto) {
    const body = new FormData();
    for (const [k, v] of Object.entries({ ...data, _csrf, ...changes }))
      body.append(k, v);
    if (foto)
      body.append(
        "foto",
        new Blob([foto], { type: "image/png" }),
        "contoh.png",
      );
    return body;
  }
  await request(tambah, 403, form({ _csrf: "salah" }));
  await request(tambah, 422, form({ harga: "0" }));
  await request(tambah, 422, form({}, "bukan-foto"));
  await request(tambah, 400, form({}, Buffer.alloc(5 * 1024 * 1024 + 1)));
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=",
    "base64",
  );
  await request(tambah, 303, form({}, png));
  const { rows } = await db.query("SELECT id FROM mobil");
  assert.equal(rows.length, 1);
  const detail = "/mobil/" + rows[0].id,
    edit = "/admin" + detail + "/edit",
    hapus = "/admin" + detail + "/hapus";
  assert.match(await html("/admin"), /Daihatsu Xenia/);
  const katalog = await html("/");
  assert.match(katalog, /Daihatsu Xenia/);
  assert.doesNotMatch(katalog, /admin/i);
  assert.match(katalog, /smgarageid<\/title>/);
  assert.match(katalog, /https:\/\/www\.instagram\.com\/smgarageid\//);
  assert.match(katalog, /https:\/\/wa\.me\/6282228009494/);
  const page = await html(detail);
  assert.doesNotMatch(page, /admin/i);
  assert.doesNotMatch(
    await (await request("/tidak-ada", 404)).text(),
    /admin/i,
  );
  assert.match(page, /wa.me\/6281234567890/);
  assert.match(page, /&lt;contoh&gt;/);
  assert.match(await html(edit), /189000000/);
  await request(edit, 303, form({ whatsapp: "" }));
  const defaultContact = await html(detail);
  assert.match(defaultContact, /wa\.me\/6282228009494\?text=/);
  assert.match(defaultContact, /@smgarageid/);
  await request(edit, 303, form({ status: "terjual", harga: "175000000" }));
  const sold = await html(detail);
  assert.match(sold, /terjual/);
  assert.match(sold, /175\.000\.000/);
  assert.doesNotMatch(sold, /wa.me\//);
  const foto = await request(detail + "/foto", 200);
  assert.equal(foto.headers.get("content-type"), "image/png");
  assert.deepEqual(Buffer.from(await foto.arrayBuffer()), png);
  await request(hapus, 403, new URLSearchParams());
  await request(hapus, 303, new URLSearchParams({ _csrf }));
  await request(detail, 404);
  await request(detail + "/foto", 404);
  await request("/mobil/abc", 404);
  await request("/admin/logout", 303, new URLSearchParams({ _csrf }));
  await request("/admin", 303);
  await db.query("UPDATE admin SET nama = $1 WHERE nama = $2", [
    "pemilik",
    admin.username,
  ]);
  const tokenBaru = await csrf(login);
  await request(
    login,
    401,
    new URLSearchParams({ ...admin, _csrf: tokenBaru }),
  );
  await request(
    login,
    303,
    new URLSearchParams({ ...admin, username: "pemilik", _csrf: tokenBaru }),
  );
  const baru = randomBytes(20).toString("hex");
  await simpanAdmin(db, "pemilik", baru);
  assert.equal(await cekLogin(db, "pemilik", admin.password), false);
  assert.equal(await cekLogin(db, "pemilik", baru), true);
  await db.query("DELETE FROM admin WHERE nama = $1", ["pemilik"]);
  await siapkanAdmin(db);
  assert.equal((await db.query("SELECT * FROM admin")).rowCount, 0);
  assert.equal(await cekLogin(db, admin.username, admin.password), false);
});

test("Mobil contoh tidak dobel dan foto admin menggantikan ilustrasi", async (t) => {
  const { tambahContoh } = require("../contoh.cjs");
  const { daftar, simpan, cari } = require("../mobil.cjs");
  const db = new Client({ connectionTimeoutMillis: 5000 });
  await db.connect();
  t.after(() => db.end());
  await db.query("CREATE TEMP TABLE mobil (LIKE public.mobil INCLUDING ALL)");
  await db.query("SET search_path TO pg_temp");
  await siapkanTabel(db);
  await simpan(db, null, {
    ...data,
    merek: "Toyota",
    model: "Avanza",
    tahun: 2020,
  });
  assert.equal(await tambahContoh(db), 7);
  assert.equal(await tambahContoh(db), 0);
  const semua = await daftar(db);
  assert.equal(semua.length, 8);
  assert.equal(new Set(semua.map((m) => m.gambar)).size, 8);
  const fs = require("node:fs");
  for (const m of semua) {
    assert.ok(m.ilustrasi);
    assert.ok(fs.existsSync("public" + m.gambar));
  }
  const krista = semua.find((m) => m.model.includes("Krista"));
  assert.equal(krista.tahun, 2002);
  assert.match(krista.deskripsi, /hitam/);
  assert.ok(
    semua
      .filter((m) => m.model !== "Avanza")
      .every((m) => m.lokasi === "Malang"),
  );
  await simpan(db, krista.id, krista, fs.readFileSync("public/krista.webp"));
  assert.equal((await cari(db, krista.id)).ilustrasi, false);
});
