const toko = require("./toko.cjs");

// Urutan tampilan di katalog, dari depan ke belakang.
const contoh = [
  {
    merek: "Toyota",
    model: "Innova Reborn",
    tahun: 2021,
    gambar: "/innova.webp",
    transmisi: "Otomatis",
    bahan_bakar: "Diesel",
    harga: 319000000,
    kilometer: 64200,
    warna: "#235990",
    deskripsi:
      "Kijang Innova Reborn 2.4 G berwarna abu-abu metalik. MPV tiga baris untuk perjalanan bersama keluarga.",
  },
  {
    merek: "Daihatsu",
    model: "Gran Max Pick Up",
    tahun: 2022,
    gambar: "/granmax.webp",
    transmisi: "Manual",
    bahan_bakar: "Bensin",
    harga: 103000000,
    kilometer: 51300,
    warna: "#9e492a",
    deskripsi:
      "Gran Max 1.5 dengan kabin tunggal dan bak terbuka. Cocok untuk mengantar barang dagangan di dalam kota.",
  },
  {
    merek: "Mitsubishi",
    model: "L300 Pick Up",
    tahun: 2021,
    gambar: "/l300.webp",
    transmisi: "Manual",
    bahan_bakar: "Diesel",
    harga: 158000000,
    kilometer: 87400,
    warna: "#176a70",
    deskripsi:
      "Colt L300 2.5 diesel hitam dengan bak datar untuk mengangkut hasil kebun atau keperluan toko.",
  },
  {
    merek: "Toyota",
    model: "New Kijang Krista",
    tahun: 2002,
    gambar: "/krista.webp",
    transmisi: "Manual",
    bahan_bakar: "Bensin",
    harga: 87000000,
    kilometer: 178500,
    warna: "#353945",
    deskripsi:
      "Kijang Kapsul Krista tahun 2002 dengan bodi hitam mengilap dan aksen krom. Pilihan klasik untuk penggemar Kijang tiga baris.",
  },
  {
    merek: "Honda",
    model: "Brio RS",
    tahun: 2022,
    gambar: "/brio.webp",
    transmisi: "CVT",
    bahan_bakar: "Bensin",
    harga: 169000000,
    kilometer: 31600,
    warna: "#584485",
    deskripsi:
      "Hatchback kuning dengan aksen hitam dan transmisi CVT. Bodinya ringkas untuk parkir dan berkendara di perkotaan.",
  },
  {
    merek: "Mitsubishi",
    model: "Xpander Ultimate",
    tahun: 2023,
    gambar: "/xpander.webp",
    transmisi: "CVT",
    bahan_bakar: "Bensin",
    harga: 244000000,
    kilometer: 27800,
    warna: "#87233e",
    deskripsi:
      "Xpander Ultimate merah dengan tiga baris kursi. Baris terakhir bisa dilipat saat perlu membawa lebih banyak barang.",
  },
  {
    merek: "Toyota",
    model: "Fortuner VRZ",
    tahun: 2021,
    gambar: "/fortuner.webp",
    transmisi: "Otomatis",
    bahan_bakar: "Diesel",
    harga: 389000000,
    kilometer: 71900,
    warna: "#34516b",
    deskripsi:
      "Fortuner 2.4 VRZ putih dengan transmisi otomatis. SUV diesel tiga baris dengan posisi duduk tinggi.",
  },
].map((m) => ({ ...m, lokasi: toko.lokasi }));

const kunci = (m) => `${m.merek} ${m.model} ${m.tahun}`.toLowerCase();
const gambar = new Map(contoh.map((m) => [kunci(m), m.gambar]));
gambar.set("toyota avanza 2020", "/avanza.png");
const ilustrasiUntuk = (mobil) => gambar.get(kunci(mobil));

module.exports = { contoh, kunci, ilustrasiUntuk };
