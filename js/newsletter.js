"use strict";

(function () {
    const KEY_PREFERENSI = "kopi-nusa-preferensi-kontak";
    const ringkasan = document.querySelector("#preferensi-ringkasan");

    if (!ringkasan) return;

    const LABEL = {
        paket: { rumahan: "Paket rumahan", kantor: "Paket kantor", reseller: "Paket reseller" },
        topik: { produk: "Informasi produk", pesanan: "Status pesanan", "kerja-sama": "Kerja sama" },
        waktu: { pagi: "Pagi (08.00–11.00)", siang: "Siang (11.00–15.00)", sore: "Sore (15.00–20.00)" },
    };

    function labelDari(kelompok, nilai) {
        const peta = LABEL[kelompok];
        if (typeof nilai === "string" && Object.prototype.hasOwnProperty.call(peta, nilai)) {
            return peta[nilai];
        }
        return "-";
    }

    function bacaTersimpan() {
        try {
            const mentah = localStorage.getItem(KEY_PREFERENSI);
            if (mentah === null) return null;
            const data = JSON.parse(mentah);
            return data !== null && typeof data === "object" && !Array.isArray(data) ? data : null;
        } catch (error) {
            return null;
        }
    }

    function tulisRingkasan(data) {
        if (!data) {
            ringkasan.textContent = "Belum ada preferensi tersimpan.";
            return;
        }

        let teks =
            `Preferensi tersimpan — Paket: ${labelDari("paket", data.paket)}; ` +
            `Topik: ${labelDari("topik", data.topik)}; ` +
            `Waktu kontak: ${labelDari("waktu", data.waktu)}.`;

        const waktuSimpan = new Date(data.updatedAt);
        if (typeof data.updatedAt === "string" && !Number.isNaN(waktuSimpan.getTime())) {
            teks += ` Diperbarui: ${waktuSimpan.toLocaleString("id-ID")}.`;
        }
        ringkasan.textContent = teks;
    }

    document.addEventListener("preferensi:berubah", (event) => {
        const detail = event.detail;
        tulisRingkasan(detail && "preferensi" in detail ? detail.preferensi : bacaTersimpan());
    });

    tulisRingkasan(bacaTersimpan());
})();