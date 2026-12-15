const test = require("node:test");
const assert = require("node:assert/strict");
const { Client } = require("pg");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { once } = require("node:events");
const { randomBytes } = require("node:crypto");
const { buatApp } = require("../server.cjs");
const { siapkanAdmin, simpanAdmin } = require("../admin.cjs");
const mentah = require("../database/unf.json");
require("dotenv").config({ quiet: true });

test("Penjualan, rekap dan pembayaran di schema pengujian terisolasi", async (t) => {
  const db = new Client();
  await db.connect();
  const schema = "uji_" + randomBytes(10).toString("hex");
  const ganti = (sql) => sql.replaceAll("demo_smgarageid", schema);
  const skrip = (nama) => ganti(readFileSync(join(__dirname, "../database", nama + ".sql"), "utf8"));
  await db.query(skrip("01_skema"));
  t.after(async () => {
    await db.query("ROLLBACK");
    await db.query("DROP SCHEMA " + schema + " CASCADE");
    await db.end();
  });
  await db.query(skrip("02_data"));
  await db.query(skrip("04_latihan"));
  const query = (sql, params) => db.query(ganti(sql), params);
  const pool = { query, connect: async () => ({ query, release() {} }) };
  const data = await query(`SELECT nota, to_char(p.tanggal,'YYYY-MM-DD') tanggal,
      id_pelanggan pelanggan, nama, kecamatan, id_unit unit, id_model model, merek, tipe, tahun,
      harga::integer, json_agg(json_build_object('tanggal',b.tanggal,'jumlah',b.jumlah)
        ORDER BY b.urutan) pembayaran
    FROM demo_smgarageid.penjualan p JOIN demo_smgarageid.pelanggan USING (id_pelanggan)
    JOIN demo_smgarageid.unit USING (id_unit) JOIN demo_smgarageid.model USING (id_model)
    JOIN demo_smgarageid.pembayaran b USING (nota)
    GROUP BY 1,2,3,4,5,6,7,8,9,10,11 ORDER BY 1`);
  assert.deepEqual(data.rows, mentah);
  const rekap = async () => (await db.query(skrip("03_rekap"))).rows;
  const awal = await rekap();
  assert.equal(awal.reduce((sum,r) => sum + Number(r.sisa), 0), 25000000);
  await assert.rejects(query("INSERT INTO demo_smgarageid.pembayaran VALUES ('N07',3,CURRENT_DATE,-1)"), { code:"23514" });
  await assert.rejects(query("INSERT INTO demo_smgarageid.pembayaran VALUES ('N00',1,CURRENT_DATE,1)"), { code:"23503" });
  await assert.rejects(query("INSERT INTO demo_smgarageid.pembayaran VALUES ('N07',1,CURRENT_DATE,1)"), { code:"23505" });
  await db.query("SET search_path TO pg_temp");
  await siapkanAdmin(db);
  const password = randomBytes(16).toString("hex");
  await simpanAdmin(db, "tester", password);
  const server = buatApp(pool).listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  let cookie;
  async function req(path, status, body) {
    const r = await fetch("http://127.0.0.1:" + server.address().port + path, {
      method: body ? "POST" : "GET", redirect: "manual",
      headers: cookie ? { cookie } : {}, body: body && new URLSearchParams(body),
    });
    cookie = r.headers.get("set-cookie")?.split(";")[0] ?? cookie;
    assert.equal(r.status, status);
    return r.text();
  }
  const url = "/admin/penjualan", login = "/admin/login", bayar = url + "/N07/bayar";
  const token = html => html.match(/name="_csrf" value="([^"]+)"/)[1];
  await req(url, 303);
  await req(login, 303, { username:"tester", password, _csrf: token(await req(login, 200)) });
  const html = await req(url, 200);
  assert.match(html, /L300 Pick Up/);
  const form = { _csrf: token(html), urutan:"3", jumlah:"10000000", aksi:"simpan" };
  await req(bayar, 403, {...form, _csrf:""});
  await req(bayar, 303, {...form, aksi:"latihan"});
  assert.match(await req(url, 200), /ROLLBACK/);
  await req(bayar, 303, {...form, jumlah:"10000001"});
  await req(bayar, 303, {...form, jumlah:"-1"});
  assert.deepEqual(await rekap(), awal);
  await req(bayar, 303, form);
  await req(bayar, 303, form);
  assert.equal((await rekap()).find(r => r.merek === "Mitsubishi").sisa, "0");
});
