"use strict";

(function () {
  const form = document.querySelector("#form-kontak");
  const preview = document.querySelector("#preview-form");

  if (!form || !preview) return;

  const formFeedback = document.querySelector("#form-feedback");
  const topikGroup = document.querySelector("#topik-group");
  const topikError = document.querySelector("#topik-error");
  const topikInputs = Array.from(form.querySelectorAll('input[name="topik"]'));
  const waktuInputs = Array.from(form.querySelectorAll('input[name="waktu"]'));
  const paketField = form.querySelector("#paket");

  const fields = ["nama", "email", "telepon", "paket", "pesan", "setuju"]
    .map((id) => form.querySelector(`#${id}`))
    .filter(Boolean);

  const PESAN_AWAL = "Data form akan muncul setelah tombol dikirim.";
  const KEY_PREFERENSI = "kopi-nusa-preferensi-kontak";

  const PESAN_ERROR = {
    nama: {
      valueMissing: "Nama wajib diisi.",
      tooShort: "Nama minimal 3 karakter.",
    },
    email: {
      valueMissing: "Email wajib diisi.",
      typeMismatch: "Format email belum benar, contoh: kopi@contoh.com.",
    },
    telepon: {
      patternMismatch: "Format nomor telepon belum sesuai, contoh: 081234567890.",
    },
    paket: {
      valueMissing: "Pilih paket yang diminati.",
    },
    topik: {
      valueMissing: "Pilih topik pertanyaan.",
    },
    pesan: {
      valueMissing: "Pesan wajib diisi.",
      tooShort: "Pesan minimal 20 karakter.",
    },
    setuju: {
      valueMissing: "Konfirmasi persetujuan wajib dicentang.",
    },
  };

  function adalahTeks(field) {
    return field.matches('textarea, input[type="text"]');
  }

  function getFieldError(field) {
    const pesan = PESAN_ERROR[field.id] || {};
    const validity = field.validity;
    const teks = adalahTeks(field);
    const nilaiBersih = teks ? field.value.trim() : field.value;

    if (validity.valueMissing || (teks && field.required && nilaiBersih === "")) {
      return pesan.valueMissing || "Bagian ini wajib diisi.";
    }
    if (validity.typeMismatch) {
      return pesan.typeMismatch || "Format data belum sesuai.";
    }
    if (field.type === "email" && field.value && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(field.value)) {
      return pesan.typeMismatch || "Format data belum sesuai.";
    }
    if (validity.tooShort || (teks && field.minLength > 0 && nilaiBersih.length > 0 && nilaiBersih.length < field.minLength)) {
      return pesan.tooShort || `Isi minimal ${field.minLength} karakter.`;
    }
    if (validity.patternMismatch) {
      return pesan.patternMismatch || "Format belum sesuai contoh yang diminta.";
    }
    return "";
  }

  function tampilkanError(field, pesan) {
    const error = document.querySelector(`#${field.id}-error`);
    field.setCustomValidity(pesan);
    field.setAttribute("aria-invalid", pesan ? "true" : "false");
    if (error) error.textContent = pesan;
  }

  function validasiField(field) {
    field.setCustomValidity("");
    const pesan = getFieldError(field);
    tampilkanError(field, pesan);
    return pesan === "";
  }

  function setTopikError(pesan) {
    topikInputs.forEach((input, index) => input.setCustomValidity(index === 0 ? pesan : ""));
    if (topikGroup) topikGroup.setAttribute("aria-invalid", pesan ? "true" : "false");
    if (topikError) topikError.textContent = pesan;
  }

  function validasiTopik() {
    const valid = topikInputs.some((input) => input.checked);
    setTopikError(valid ? "" : PESAN_ERROR.topik.valueMissing);
    return valid;
  }

  function setFeedback(pesan, sukses) {
    if (!formFeedback) return;
    formFeedback.textContent = pesan;
    formFeedback.classList.toggle("success", Boolean(sukses));
  }

  function urutDom(a, b) {
    if (a === b) return 0;
    return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
  }

  function tampilkanPreview() {
    const data = new FormData(form);
    preview.textContent = [
      `Nama: ${data.get("nama")}`,
      `Email: ${data.get("email")}`,
      `Telepon: ${data.get("telepon") || "-"}`,
      `Paket: ${data.get("paket")}`,
      `Topik: ${data.get("topik")}`,
      `Waktu kontak: ${data.get("waktu") || "-"}`,
      `Pesan: ${data.get("pesan")}`,
    ].join("\n");
    setFeedback("Form valid. Preview berhasil dibuat.", true);
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const tidakValid = fields.filter((field) => !validasiField(field));
    if (!validasiTopik() && topikInputs.length > 0) tidakValid.push(topikInputs[0]);

    if (tidakValid.length > 0 || !form.checkValidity()) {
      preview.textContent = PESAN_AWAL;
      setFeedback(`Form belum bisa dikirim: ${tidakValid.length} bagian perlu diperbaiki.`, false);

      tidakValid.sort(urutDom);
      const pertama = tidakValid[0];
      if (pertama) {
        pertama.focus();
        pertama.reportValidity();
      } else {
        form.reportValidity();
      }
      return;
    }

    tampilkanPreview();
  });

  form.addEventListener("change", (event) => {
    const target = event.target;
    if (fields.includes(target)) {
      validasiField(target);
    } else if (target.name === "topik") {
      validasiTopik();
    }
  });

  form.addEventListener("input", (event) => {
    const target = event.target;
    if (fields.includes(target) && target.getAttribute("aria-invalid") === "true") {
      validasiField(target);
    }
  });

  form.addEventListener("reset", () => {
    fields.forEach((field) => tampilkanError(field, ""));
    setTopikError("");
    setFeedback("", false);
    preview.textContent = PESAN_AWAL;
  });

  const simpanButton = document.querySelector("#simpan-preferensi");
  const hapusButton = document.querySelector("#hapus-preferensi");
  const statusPreferensi = document.querySelector("#preferensi-status");

  function setStatusPreferensi(pesan, sukses) {
    if (!statusPreferensi) return;
    statusPreferensi.textContent = pesan;
    statusPreferensi.classList.toggle("success", Boolean(sukses));
  }

  function umumkanPerubahan(preferensi) {
    document.dispatchEvent(new CustomEvent("preferensi:berubah", { detail: { preferensi } }));
  }

  function nilaiRadioTerpilih(inputs) {
    const terpilih = inputs.find((input) => input.checked);
    return terpilih ? terpilih.value : "";
  }

  function ambilPilihanForm() {
    return {
      paket: paketField ? paketField.value : "",
      topik: nilaiRadioTerpilih(topikInputs),
      waktu: nilaiRadioTerpilih(waktuInputs),
    };
  }

  function terapkanRadio(inputs, nilai) {
    inputs.forEach((input) => {
      input.checked = typeof nilai === "string" && input.value === nilai;
    });
  }

  function terapkanPreferensi(data) {
    if (paketField) {
      const adaPilihan = Array.from(paketField.options).some(
        (opsi) => opsi.value !== "" && opsi.value === data.paket
      );
      paketField.value = adaPilihan ? data.paket : "";
    }
    terapkanRadio(topikInputs, data.topik);
    terapkanRadio(waktuInputs, data.waktu);
  }

  function bersihkanPilihanPreferensi() {
    if (paketField) {
      paketField.value = "";
      tampilkanError(paketField, "");
    }
    terapkanRadio(topikInputs, "");
    terapkanRadio(waktuInputs, "");
    setTopikError("");
  }

  function simpanPreferensi() {
    const pilihan = ambilPilihanForm();

    if (!pilihan.paket && !pilihan.topik && !pilihan.waktu) {
      setStatusPreferensi("Pilih minimal satu paket, topik, atau waktu kontak sebelum menyimpan.", false);
      return;
    }

    const preferensi = {
      paket: pilihan.paket,
      topik: pilihan.topik,
      waktu: pilihan.waktu,
      updatedAt: new Date().toISOString(),
    };

    try {
      localStorage.setItem(KEY_PREFERENSI, JSON.stringify(preferensi));
    } catch (error) {
      console.warn("Preferensi tidak dapat disimpan.", error);
      setStatusPreferensi("Preferensi gagal disimpan. Penyimpanan browser mungkin dinonaktifkan.", false);
      return;
    }

    umumkanPerubahan(preferensi);
    setStatusPreferensi("Preferensi berhasil disimpan di browser ini.", true);
  }

  function muatPreferensi() {
    try {
      const tersimpan = localStorage.getItem(KEY_PREFERENSI);
      if (tersimpan === null) {
        umumkanPerubahan(null);
        return;
      }

      const preferensi = JSON.parse(tersimpan);
      if (preferensi === null || typeof preferensi !== "object" || Array.isArray(preferensi)) {
        throw new TypeError("Struktur preferensi tidak valid.");
      }

      terapkanPreferensi(preferensi);
      umumkanPerubahan(preferensi);
    } catch (error) {
      console.warn("Preferensi tidak valid, data dibersihkan.", error);
      try {
        localStorage.removeItem(KEY_PREFERENSI);
      } catch (errorHapus) {
        console.warn("Data preferensi rusak tidak dapat dihapus.", errorHapus);
      }
      umumkanPerubahan(null);
      setStatusPreferensi("Data preferensi tersimpan rusak dan sudah dibersihkan. Form tetap dapat dipakai.", false);
    }
  }

  function hapusPreferensi() {
    try {
      localStorage.removeItem(KEY_PREFERENSI);
    } catch (error) {
      console.warn("Preferensi tidak dapat dihapus.", error);
      setStatusPreferensi("Preferensi gagal dihapus. Penyimpanan browser mungkin dinonaktifkan.", false);
      return;
    }

    bersihkanPilihanPreferensi();
    umumkanPerubahan(null);
    setStatusPreferensi("Preferensi dihapus dari browser ini.", true);
  }

  if (simpanButton) simpanButton.addEventListener("click", simpanPreferensi);
  if (hapusButton) hapusButton.addEventListener("click", hapusPreferensi);

  muatPreferensi();
})();