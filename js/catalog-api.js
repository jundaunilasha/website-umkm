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

function isValidProduct(item) {
  return (
    item !== null &&
    typeof item === "object" &&
    typeof item.nama === "string" && item.nama.trim() !== "" &&
    typeof item.kategori === "string" &&
    Number.isFinite(item.harga) &&
    Number.isFinite(item.stok)
  );
}

function createStateCard(kind, title, text, withRetry = false) {
  const card = document.createElement("div");
  card.className = `js-product-card state-card state-card-${kind}`;

  const h3 = document.createElement("h3");
  h3.textContent = title;

  const p = document.createElement("p");
  p.textContent = text;

  card.append(h3, p);

  if (withRetry) {
    const retry = document.createElement("button");
    retry.type = "button";
    retry.textContent = "Coba lagi";
    retry.addEventListener("click", loadProducts);
    card.append(retry);
  }
  return card;
}

function createProductCard(product) {
  const article = document.createElement("article");
  article.className = "js-product-card";

  if (product.isUnggulan) {
    const badge = document.createElement("span");
    badge.className = "badge-unggulan";
    badge.textContent = "Unggulan";
    article.append(badge);
  }

  const kategori = document.createElement("p");
  kategori.className = "eyebrow";
  kategori.textContent = product.kategori;

  const judul = document.createElement("h3");
  judul.textContent = product.nama;

  const deskripsi = document.createElement("p");
  deskripsi.textContent = product.deskripsi ?? "";

  const harga = document.createElement("p");
  harga.className = "price";
  harga.textContent = formatRupiah(product.harga);

  const info = getStockInfo(product.stok);
  const stok = document.createElement("span");
  stok.className = info.className;
  stok.textContent = info.label;

  article.append(kategori, judul, deskripsi, harga, stok);
  return article;
}

function renderFeaturedSummary(items) {
  if (!produkUnggulan) return;
  const nama = items.filter((item) => item.isUnggulan).map((item) => item.nama);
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

    products = data.filter(isValidProduct);
    if (products.length !== data.length) {
      console.warn(`${data.length - products.length} item produk dilewati karena field tidak lengkap.`);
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