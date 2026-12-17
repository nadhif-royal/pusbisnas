// ==============================================
// URUTAN KARTU "ONGOING COMPETITIONS"
// Dipakai bersama oleh beranda (js/cms.js) dan preview di dashboard admin (js/admin.js),
// supaya susunan yang terlihat di admin pasti sama dengan yang tampil di website.
// ==============================================

// Aturan otomatis (dipakai bila "urutan" kosong): Buka -> Segera Hadir -> Ditutup -> Berakhir
export const STATUS_WEIGHT = {
    "Pendaftaran Buka": 1,
    "Segera Hadir": 2,
    "Pendaftaran Ditutup": 3,
    "Event Telah Berakhir": 4
};

// Field "urutan" (opsional, diisi di admin): 1 = paling kiri. Kosong / tidak valid = null.
export function urutanOf(d) {
    if (!d || d.urutan === undefined || d.urutan === null || d.urutan === "") return null;
    const n = Number(d.urutan);
    return Number.isFinite(n) && n > 0 ? n : null;
}

// Mengembalikan salinan array yang sudah terurut. Aturan:
// 1) yang punya urutan tampil lebih dulu, naik menurut angka;
// 2) sesama angka atau sesama kosong: menurut bobot status;
// 3) sisanya mempertahankan urutan awal (sort bawaan browser bersifat stabil).
export function sortOngoing(list) {
    return list.slice().sort((a, b) => {
        const uA = urutanOf(a);
        const uB = urutanOf(b);
        if (uA !== null && uB === null) return -1;
        if (uA === null && uB !== null) return 1;
        if (uA !== null && uB !== null && uA !== uB) return uA - uB;
        const wA = STATUS_WEIGHT[a.status] || 99;
        const wB = STATUS_WEIGHT[b.status] || 99;
        return wA - wB;
    });
}

// Urutan kartu ARSIP di beranda: "order" kecil = paling atas. Kosong / tidak valid = 99 (paling bawah).
// Pengelolaannya lewat panel "Atur Urutan" di admin: posisi 1 = paling atas (terbaru).
export function orderOf(d) {
    if (!d || d.order === undefined || d.order === null || d.order === "") return 99;
    const n = Number(d.order);
    return Number.isFinite(n) ? n : 99;
}

export function sortArsip(list) {
    return list.slice().sort((a, b) => orderOf(a) - orderOf(b));
}
