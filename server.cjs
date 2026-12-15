const toko = require("./toko.cjs");
const path = require("node:path");
const { randomBytes, timingSafeEqual } = require("node:crypto");
const express = require("express");
const session = require("express-session");
const multer = require("multer");
const { Pool } = require("pg");
const mobil = require("./mobil.cjs");
const { siapkanAdmin, cekLogin } = require("./admin.cjs");

const token = () => randomBytes(32).toString("hex");
const unggah = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 16, fieldSize: 24000 },
}).single("foto");

function sama(input, expected) {
  if (typeof input !== "string") return false;
  const a = Buffer.from(input),
    b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function buatApp(db) {
  const app = express();
  app.disable("x-powered-by");
  app.set("view engine", "ejs");
  app.set("views", path.join(__dirname, "views"));
  app.locals.toko = toko;
  app.locals.rupiah = (n) =>
    n.toLocaleString("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    });
  app.locals.km = (n) => n.toLocaleString("id-ID") + " km";
  app.use((req, res, next) => {
    res.set("X-Content-Type-Options", "nosniff");
    res.set(
      "Content-Security-Policy",
      "default-src 'self'; img-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
    );
    next();
  });
  app.use(express.static(path.join(__dirname, "public")));
  app.get("/albert-sans.woff2", (req, res) =>
    res.sendFile(
      path.join(
        __dirname,
        "node_modules/@fontsource-variable/albert-sans/files/albert-sans-latin-wght-normal.woff2",
      ),
    ),
  );
  app.use(express.urlencoded({ extended: false, limit: "40kb" }));

  function gagal(res, status, pesan) {
    return res.status(status).render("error", { pesan, status });
  }
  const tidakAda = (res) => gagal(res, 404, "Mobil tidak ditemukan.");
  app.param("id", (req, res, next, id) => {
    if (!/^[1-9]\d{0,9}$/.test(id) || Number(id) > 2147483647)
      return tidakAda(res);
    next();
  });

  app.get("/", async (req, res) => {
    const daftar = await mobil.daftar(db);
    res.render("index", { daftar, pilihan: daftar.slice(0, 8) });
  });
  app.get("/mobil/:id", async (req, res) => {
    const data = await mobil.cari(db, req.params.id);
    if (!data) return tidakAda(res);
    res.render("detail", { mobil: data });
  });
  app.get("/mobil/:id/foto", async (req, res) => {
    const { rows } = await db.query("SELECT foto FROM mobil WHERE id=$1", [
      req.params.id,
    ]);
    const foto = rows[0]?.foto;
    const tipe = mobil.tipeFoto(foto);
    if (!tipe) return res.sendStatus(404);
    res.type(tipe).set("Cache-Control", "no-cache").send(foto);
  });

  app.use(
    "/admin",
    session({
      name: "mobil.sid",
      secret: token(),
      resave: false,
      saveUninitialized: false,
      cookie: {
        path: "/admin",
        maxAge: 8 * 3600000,
        httpOnly: true,
        sameSite: "strict",
      },
    }),
  );
  app.use("/admin", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    res.locals.csrf = req.session.csrf ||= token();
    next();
  });
  function cekToken(req, res, next) {
    if (!sama(req.body?._csrf, req.session.csrf))
      return gagal(
        res,
        403,
        "Sesi tidak valid. Muat ulang halaman dan coba lagi.",
      );
    next();
  }
  app.get("/admin/login", (req, res) => {
    if (req.session.admin) return res.redirect("/admin");
    res.render("admin/login", { error: null });
  });
  // Server ini hanya mendengarkan koneksi lokal.
  let gagalLogin = [];
  app.post("/admin/login", cekToken, async (req, res, next) => {
    gagalLogin = gagalLogin.filter((waktu) => Date.now() - waktu < 60000);
    if (gagalLogin.length >= 8)
      return res
        .status(429)
        .render("admin/login", { error: "Coba lagi satu menit lagi." });
    if (!(await cekLogin(db, req.body.username, req.body.password))) {
      gagalLogin.push(Date.now());
      return res
        .status(401)
        .render("admin/login", { error: "Nama atau password salah." });
    }
    req.session.regenerate((err) => {
      if (err) return next(err);
      gagalLogin = [];
      req.session.admin = true;
      req.session.csrf = token();
      res.redirect(303, "/admin");
    });
  });
  app.use("/admin", (req, res, next) => {
    if (!req.session.admin) return res.redirect(303, "/admin/login");
    next();
  });
  app.post("/admin/logout", cekToken, (req, res, next) => {
    req.session.destroy((err) => {
      if (err) return next(err);
      res
        .clearCookie("mobil.sid", { path: "/admin" })
        .redirect(303, "/admin/login");
    });
  });
  app.get("/admin", async (req, res) => {
    const daftar = await mobil.daftar(db);
    const pesan = req.session.pesan;
    delete req.session.pesan;
    res.render("admin/index", { daftar, pesan });
  });

  require("./penjualan.cjs")(app, db, cekToken);

  async function muatForm(req, res, next) {
    const data = req.params.id
      ? await mobil.cari(db, req.params.id)
      : {
          lokasi: toko.lokasi,
          warna: mobil.warnaAwal,
          status: "tersedia",
          gambar: "/kosong.svg",
        };
    if (!data) return tidakAda(res);
    res.locals.mobil = data;
    res.locals.masalah = [];
    next();
  }
  const form = ["/admin/mobil/tambah", "/admin/mobil/:id/edit"];
  app.get(form, muatForm, (req, res) => res.render("admin/form"));
  app.post(
    form,
    muatForm,
    (req, res, next) => {
      unggah(req, res, (err) => {
        if (err)
          return gagal(
            res,
            400,
            "Unggah satu foto JPG, PNG, atau WebP maksimal 5 MB.",
          );
        next();
      });
    },
    cekToken,
    async (req, res) => {
      const { nilai, masalah } = mobil.validasi(req.body);
      if (req.file && !mobil.tipeFoto(req.file.buffer))
        masalah.push("Format foto harus JPG, PNG, atau WebP.");
      if (masalah.length) {
        if (req.file) masalah.push("Pilih ulang foto sebelum menyimpan.");
        return res.status(422).render("admin/form", {
          mobil: { ...res.locals.mobil, ...nilai },
          masalah,
        });
      }
      const hasil = await mobil.simpan(
        db,
        req.params.id,
        nilai,
        req.file?.buffer,
      );
      if (!hasil.rowCount) return tidakAda(res);
      req.session.pesan = req.params.id
        ? "Perubahan berhasil disimpan."
        : "Mobil berhasil ditambahkan.";
      res.redirect(303, "/admin");
    },
  );
  app.post("/admin/mobil/:id/hapus", cekToken, async (req, res) => {
    const hasil = await db.query("DELETE FROM mobil WHERE id=$1", [
      req.params.id,
    ]);
    if (!hasil.rowCount) return tidakAda(res);
    req.session.pesan = "Mobil berhasil dihapus.";
    res.redirect(303, "/admin");
  });
  app.use((req, res) => gagal(res, 404, "Halaman tidak ditemukan."));
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    console.error("Permintaan gagal", err.code || err.message);
    if (err.status === 413)
      return gagal(res, 413, "Data yang dikirim terlalu besar.");
    gagal(res, 500, "Permintaan gagal diproses. Silakan coba lagi.");
  });
  return app;
}

if (require.main === module) {
  require("dotenv").config({ path: path.join(__dirname, ".env"), quiet: true });
  const db = new Pool({ connectionTimeoutMillis: 5000 });
  db.on("error", (err) =>
    console.error("Koneksi PostgreSQL terputus", err.code),
  );
  const port = Number(process.env.PORT || 3000);
  Promise.all([mobil.siapkanTabel(db), siapkanAdmin(db)])
    .then(() => {
      buatApp(db).listen(port, "127.0.0.1", () =>
        console.log(`${toko.nama} aktif di http://127.0.0.1:${port}`),
      );
    })
    .catch((err) => {
      console.error(`Gagal memulai ${toko.nama}:`, err.code, err.message);
      process.exitCode = 1;
      db.end();
    });
}
module.exports = { buatApp };
