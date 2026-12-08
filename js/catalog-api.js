const DATA_URL = "data/products.json";

const catalogStatus = document.querySelector("#catalog-status");
const produkGrid = document.querySelector("#produk-dinamis");
const produkRingkasan = document.querySelector("#produk-ringkasan");
const produkUnggulan = document.querySelector("#produk-unggulan");
const tombolFilter = document.querySelectorAll("[data-filter]");

let products = [];
let activeCategory = "Semua";
let loadState = "idle"; 

function setStatus(state, message) {
  if (!catalogStatus) return;
  catalogStatus.className = "catalog-status";
  if (state) catalogStatus.classList.add(state);
  catalogStatus.textContent = message;
}

function formatRupiah(angka) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(angka) || 0);
}

function getStockInfo(stok) {
  if (stok <= 0) return { label: "Stok habis", className: "stock-badge empty" };
  if (stok <= 4) return { label: `Stok menipis (${stok})`, className: "stock-badge warning" };
  return { label: `Tersedia (${stok})`, className: "stock-badge" };
}

function normalizeProduct(item) {
  if (item === null || typeof item !== "object" || Array.isArray(item)) return null;

  const wajibValid =
    typeof item.nama === "string" && item.nama.trim() !== "" &&
    typeof item.kategori === "string" && item.kategori.trim() !== "" &&
    Number.isFinite(item.harga) && item.harga >= 0 &&
    Number.isFinite(item.stok) && item.stok >= 0;

  if (!wajibValid) return null;

  return { ...item, nama: item.nama.trim(), kategori: item.kategori.trim() };
}

function createStateCard(kind, title, text, withRetry = false) {
  const col = document.createElement("div");
  col.className = "col-12";

  const card = document.createElement("div");
  card.className = `card js-product-card state-card state-card-${kind}`;

  const body = document.createElement("div");
  body.className = "card-body";

  const h3 = document.createElement("h3");
  h3.className = "h5 card-title";
  h3.textContent = title;

  const p = document.createElement("p");
  p.className = "card-text";
  p.textContent = text;

  body.append(h3, p);

  if (withRetry) {
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "btn btn-primary mt-2";
    retry.textContent = "Coba lagi";
    retry.addEventListener("click", loadProducts);
    body.append(retry);
  }

  card.append(body);
  col.append(card);
  return col;
}

function createProductCard(product) {
  const article = document.createElement("article");
  article.className = "col-md-6 col-lg-4";

  const card = document.createElement("div");
  card.className = "card product-card js-product-card h-100 shadow-sm";

  const body = document.createElement("div");
  body.className = "card-body d-flex flex-column gap-2";

  if (product.isUnggulan === true) {
    const badge = document.createElement("span");
    badge.className = "badge text-bg-warning align-self-start";
    badge.textContent = "Unggulan";
    body.append(badge);
  }

  const kategori = document.createElement("p");
  kategori.className = "eyebrow mb-0";
  kategori.textContent = product.kategori;

  const judul = document.createElement("h3");
  judul.className = "h5 card-title mb-0";
  judul.textContent = product.nama;

  const deskripsi = document.createElement("p");
  deskripsi.className = "card-text mb-0";
  deskripsi.textContent = typeof product.deskripsi === "string" ? product.deskripsi : "";

  const info = getStockInfo(product.stok);
  const stok = document.createElement("span");
  stok.className = `${info.className} align-self-start`;
  stok.textContent = info.label;

  const harga = document.createElement("p");
  harga.className = "price mb-0 mt-auto";
  harga.textContent = formatRupiah(product.harga);

  body.append(kategori, judul, deskripsi, harga, stok);
  card.append(body);
  article.append(card);
  return article;
}

function renderFeaturedSummary(items) {
  if (!produkUnggulan) return;
  const nama = items.filter((item) => item.isUnggulan === true).map((item) => item.nama);
  produkUnggulan.textContent =
    nama.length > 0 ? `Produk unggulan: ${nama.join(", ")}.` : "Belum ada produk unggulan.";
}

function renderProducts(items) {
  produkGrid.replaceChildren();

  if (items.length === 0) {
    loadState = "empty";
    const pesan =
      products.length === 0
        ? "Data produk kosong. Katalog belum tersedia."
        : `Belum ada produk pada kategori "${activeCategory}".`;
    produkGrid.append(createStateCard("empty", "Produk Tidak Ditemukan", pesan));
    produkRingkasan.textContent = "0 produk ditampilkan.";
    setStatus("empty", pesan);
    return;
  }

  loadState = "success";
  items.forEach((product) => produkGrid.append(createProductCard(product)));
  produkRingkasan.textContent =
    `${items.length} dari ${products.length} produk ditampilkan (kategori: ${activeCategory}).`;
  setStatus("success", `${items.length} produk berhasil dimuat.`);
}

function applyFilter(category) {
  activeCategory = category;
  const filtered =
    category === "Semua" ? products : products.filter((p) => p.kategori === category);
  renderProducts(filtered);
}

tombolFilter.forEach((button) => {
  button.addEventListener("click", (event) => {
    const aktif = event.currentTarget;
    tombolFilter.forEach((item) => {
      item.classList.remove("is-active");
      item.setAttribute("aria-pressed", "false");
    });
    aktif.classList.add("is-active");
    aktif.setAttribute("aria-pressed", "true");

    activeCategory = aktif.dataset.filter ?? "Semua";
    if (loadState === "error" || loadState === "loading" || loadState === "idle") return;
    applyFilter(activeCategory);
  });
});

async function loadProducts() {
  if (!produkGrid || !produkRingkasan) return;

  loadState = "loading";
  produkGrid.setAttribute("aria-busy", "true");
  produkGrid.replaceChildren(createStateCard("loading", "Memuat produk...", "Mohon tunggu sebentar."));
  produkRingkasan.textContent = "Memuat data produk...";
  setStatus("loading", "Memuat data produk...");

  try {
    const response = await fetch(DATA_URL);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}${response.statusText ? " " + response.statusText : ""} pada ${DATA_URL}`);
    }

    const data = await response.json();
    if (!Array.isArray(data)) {
      throw new Error("Format JSON tidak valid: data harus berupa Array of Objects.");
    }

    products = data.map(normalizeProduct).filter(Boolean);
    if (products.length !== data.length) {
      console.warn(`${data.length - products.length} item produk dilewati karena field tidak lengkap/tidak valid.`);
    }

    renderFeaturedSummary(products);
    applyFilter(activeCategory);
  } catch (error) {
    loadState = "error";
    products = [];
    let pesan = error.message;
    if (error instanceof SyntaxError) {
      pesan = "Isi JSON rusak (parse error). Periksa tanda koma/kurung pada products.json.";
    } else if (error instanceof TypeError) {
      pesan = "Permintaan gagal. Pastikan halaman dibuka lewat server lokal (bukan file://) dan koneksi stabil.";
    }
    console.error("Gagal memuat katalog:", error);

    produkGrid.replaceChildren(createStateCard("error", "Gagal Memuat Produk", pesan, true));
    produkRingkasan.textContent = "0 produk ditampilkan.";
    if (produkUnggulan) produkUnggulan.textContent = "Produk unggulan tidak dapat ditampilkan.";
    setStatus("error", `Gagal memuat produk: ${pesan}`);
  } finally {
    produkGrid.removeAttribute("aria-busy");
  }
}

loadProducts();