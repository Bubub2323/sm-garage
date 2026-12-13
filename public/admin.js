document.querySelectorAll(".delete-form").forEach((form) => {
  form.addEventListener("submit", (event) => {
    if (
      !confirm(
        `Hapus ${form.dataset.name}? Data yang dihapus tidak bisa dikembalikan.`,
      )
    )
      event.preventDefault();
  });
});
const input = document.querySelector("#photo-input");
if (input) {
  const preview = document.querySelector("#photo-preview");
  const awal = preview.src;
  let url;
  input.addEventListener("change", () => {
    if (url) URL.revokeObjectURL(url);
    preview.src = awal;
    const file = input.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert("Maksimal 5 MB.");
      input.value = "";
      return;
    }
    url = URL.createObjectURL(file);
    preview.src = url;
  });
}
