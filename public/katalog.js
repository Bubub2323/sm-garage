(() => {
  const $ = (s) => document.querySelector(s),
    hero = $(".hero"),
    stage = $(".stage");
  const slides = [...document.querySelectorAll("#slide-data i")].map((el) => ({
    ...el.dataset,
  }));
  $(".menu").onclick = () => {
    const open = $(".dropdown").hidden;
    $(".dropdown").hidden = !open;
    $(".menu").setAttribute("aria-expanded", String(open));
  };
  $(".dropdown").addEventListener("click", () => {
    $(".dropdown").hidden = true;
    $(".menu").setAttribute("aria-expanded", "false");
  });

  const filters = $(".filters");
  const cards = [...document.querySelectorAll(".car-card")];
  const normalisasi = (teks) =>
    teks
      .toLowerCase()
      .replace(/grand?\s*max/g, "granmax")
      .replace(/[\s-]+/g, "");
  function filter() {
    const { search, trans, status, year, minimum, maximum } = filters.elements;
    const kata = normalisasi(search.value);
    let count = 0;
    for (const card of cards) {
      const car = card.dataset;
      const visible =
        normalisasi(car.search + car.year).includes(kata) &&
        (!trans.value || trans.value === car.trans) &&
        (!status.value || status.value === car.status) &&
        (!year.value || year.value === car.year) &&
        (!minimum.value || Number(car.price) >= Number(minimum.value)) &&
        (!maximum.value || Number(car.price) <= Number(maximum.value));
      card.hidden = !visible;
      if (visible) count++;
    }
    $(".empty").hidden = count > 0;
    $("#jumlah").textContent = count + " mobil dalam katalog";
  }
  filters.addEventListener("input", filter);
  filters.addEventListener("submit", (e) => e.preventDefault());
  filters.addEventListener("reset", () => setTimeout(filter, 0));
  window.addEventListener("pageshow", filter);
  if (!slides.length) {
    $(".hero-kicker").textContent = "KOLEKSI BARU SEGERA HADIR";
    $(".spec-panel").hidden = true;
    $(".slide-meta").hidden = true;
    $(".prev").hidden = true;
    $(".next").hidden = true;
    return;
  }
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let pos = 0,
    anim = null,
    timer = null,
    queued = null,
    paused = false,
    drag = null;
  const wrap = (i) => ((i % slides.length) + slides.length) % slides.length;
  const layers = Array.from({ length: 7 }, () => {
    const img = new Image();
    img.className = "hero-car";
    img.alt = "";
    img.draggable = false;
    stage.append(img);
    return img;
  });
  slides.forEach((s, i) => {
    const b = document.createElement("button");
    b.setAttribute("aria-label", "Tampilkan " + s.name);
    b.onclick = () =>
      moveTo(
        Math.round(pos) +
          ((i - wrap(Math.round(pos)) + slides.length) % slides.length),
        true,
      );
    $(".slide-dots").append(b);
  });
  function color(hex) {
    return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  }
  function draw() {
    const width = hero.clientWidth,
      step = width * (width < 900 ? 0.94 : 0.62),
      base = Math.round(pos);
    layers.forEach((img, k) => {
      const index = base + k - 3,
        o = index - pos,
        t = Math.min(1, Math.abs(o)),
        scale = 1 - (1 - 0.596774) * t,
        s = slides[wrap(index)];
      if (img.dataset.photo !== s.photo) {
        img.src = s.photo;
        img.dataset.photo = s.photo;
      }
      img.style.transform = `translateX(calc(-50% + ${o * step}px)) translateY(${-t * 24}px) scale(${scale})`;
      img.style.filter = `blur(${4.5 * t}px) drop-shadow(0 24px 16px #23132125)`;
      img.style.zIndex = String(10 - Math.round(Math.abs(o) * 2));
      img.style.visibility = Math.abs(o) > 2 ? "hidden" : "visible";
    });
    const a = color(slides[wrap(Math.floor(pos))].color),
      b = color(slides[wrap(Math.floor(pos) + 1)].color),
      f = pos - Math.floor(pos),
      c = a.map((v, i) => v + (b[i] - v) * f);
    // Pertahankan kontras judul putih ketika admin memilih warna terang.
    const factor = Math.min(
      1,
      128 / Math.max(1, c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114),
    );
    const tint = (t) =>
      "rgb(" +
      c
        .map((v) => v * factor)
        .map((v) => Math.round(t < 0 ? v * (1 + t) : v + (255 - v) * t))
        .join(",") +
      ")";
    hero.style.background = `linear-gradient(180deg,${tint(-0.34)} 0%,${tint(0)} 30%,${tint(0.36)} 56%,${tint(0.82)} 100%)`;
  }
  function details(manual = false) {
    const i = wrap(Math.round(pos)),
      s = slides[i];
    $("#hero-name").textContent = s.name;
    $("#hero-info").textContent =
      s.status === "terjual" ? "TERJUAL" : "MOBIL PILIHAN";
    for (const key of ["price", "year", "km", "trans", "fuel", "place"])
      $("#hero-" + key).textContent = s[key];
    $("#hero-detail").href = "/mobil/" + s.id;
    $(".slide-count").textContent =
      String(i + 1).padStart(2, "0") +
      " / " +
      String(slides.length).padStart(2, "0");
    document.querySelectorAll(".slide-dots button").forEach((b, j) => {
      b.classList.toggle("active", i === j);
      b.setAttribute("aria-pressed", String(i === j));
    });
    if (manual) $("#announce").textContent = s.name;
  }
  function schedule() {
    clearTimeout(timer);
    if (
      !paused &&
      !reduced.matches &&
      !document.hidden &&
      !drag &&
      (!hero.matches(":focus-within") ||
        document.activeElement === $(".pause")) &&
      slides.length > 1
    )
      timer = setTimeout(() => moveTo(Math.round(pos) + 1, false), 4500);
  }
  function ease(x) {
    let lo = 0,
      hi = 1,
      t = 0.5;
    for (let i = 0; i < 20; i++) {
      t = (lo + hi) / 2;
      const v = 3 * (1 - t) * (1 - t) * t * 0.51 + t * t * t;
      if (v < x) lo = t;
      else hi = t;
    }
    return 3 * (1 - t) * t * t * 0.98 + t * t * t;
  }
  function moveTo(target, manual) {
    clearTimeout(timer);
    if (anim) {
      queued = { target, manual };
      return;
    }
    if (reduced.matches) {
      pos = target;
      draw();
      details(manual);
      schedule();
      return;
    }
    const from = pos,
      start = performance.now();
    anim = { target, id: 0 };
    function frame(now) {
      const t = Math.min(1, (now - start) / 900);
      pos = from + (target - from) * ease(t);
      draw();
      if (t < 1) anim.id = requestAnimationFrame(frame);
      else {
        anim = null;
        pos = target;
        details(manual);
        if (queued) {
          const q = queued;
          queued = null;
          moveTo(q.target, q.manual);
        } else schedule();
      }
    }
    anim.id = requestAnimationFrame(frame);
  }
  $(".prev").onclick = () => moveTo(Math.round(pos) - 1, true);
  $(".next").onclick = () => moveTo(Math.round(pos) + 1, true);
  $(".pause").hidden = reduced.matches;
  $(".pause").onclick = () => {
    paused = !paused;
    $(".pause").textContent = paused ? "▶" : "Ⅱ";
    $(".pause").setAttribute(
      "aria-label",
      paused ? "Putar slideshow" : "Jeda slideshow",
    );
    schedule();
  };
  stage.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || drag) return;
    clearTimeout(timer);
    if (anim) {
      cancelAnimationFrame(anim.id);
      anim = null;
    }
    queued = null;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, pos };
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener("pointermove", (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (Math.abs(dx) < 5 && !drag.active) return;
    if (!drag.active && Math.abs(dy) > Math.abs(dx)) return;
    drag.active = true;
    pos =
      drag.pos -
      dx / (hero.clientWidth * (hero.clientWidth < 900 ? 0.94 : 0.62));
    draw();
  });
  function release(e) {
    if (!drag || drag.id !== e.pointerId) return;
    drag = null;
    moveTo(Math.round(pos), true);
  }
  ["pointerup", "pointercancel", "lostpointercapture"].forEach((name) =>
    stage.addEventListener(name, release),
  );
  hero.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      moveTo(Math.round(pos) + 1, true);
    }
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      moveTo(Math.round(pos) - 1, true);
    }
  });
  hero.addEventListener("focusin", () => clearTimeout(timer));
  hero.addEventListener("focusout", () => setTimeout(schedule, 0));
  document.addEventListener("visibilitychange", schedule);
  reduced.addEventListener("change", () => {
    $(".pause").hidden = reduced.matches;
    if (reduced.matches && anim) {
      cancelAnimationFrame(anim.id);
      pos = anim.target;
      anim = null;
      draw();
      details();
    }
    schedule();
  });
  new ResizeObserver(draw).observe(hero);
  if (slides.length === 1) {
    stage.style.pointerEvents = "none";
    $(".prev").hidden = true;
    $(".next").hidden = true;
    $(".slide-meta").hidden = true;
    layers.slice(0, 3).forEach((i) => (i.hidden = true));
    layers.slice(4).forEach((i) => (i.hidden = true));
  }
  draw();
  details();
  schedule();
  if (!reduced.matches)
    for (const [i, el] of [
      $(".hero h1"),
      stage,
      $(".nav"),
      $(".spec-panel"),
    ].entries())
      el.animate(
        [
          { opacity: 0, translate: "0 16px" },
          { opacity: 1, translate: "0 0" },
        ],
        {
          duration: 850,
          delay: i * 60,
          easing: "cubic-bezier(.22,1,.36,1)",
          fill: "backwards",
        },
      );
})();
