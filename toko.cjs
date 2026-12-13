const nama = "smgarageid";
const telepon = "+62 822-2800-9494";

module.exports = {
  nama,
  lokasi: "Malang",
  instagram: `https://www.instagram.com/${nama}/`,
  telepon,
  whatsapp: telepon.replace(/\D/g, ""),
};
