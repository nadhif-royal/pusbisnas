// ==============================================
// FIREBASE ADMIN DASHBOARD SCRIPT (CRUD LENGKAP)
// ==============================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.18.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js";
// Tambahan: doc, getDoc, dan updateDoc untuk fitur Edit
import { getFirestore, collection, getDocs, addDoc, updateDoc, deleteDoc, doc, getDoc, setDoc, serverTimestamp, writeBatch } from "https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js";
import { sortOngoing, sortArsip, urutanOf, orderOf } from "./ongoing-order.js";

const firebaseConfig = {
    apiKey: "AIzaSyARWa3rTSLxoaLBqYT09URuHuUyhH0SkJE",
    authDomain: "pusbisnas-cms.firebaseapp.com",
    projectId: "pusbisnas-cms",
    storageBucket: "pusbisnas-cms.firebasestorage.app",
    messagingSenderId: "265564239360",
    appId: "1:265564239360:web:dca3b3d266572bb0248ae5"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const dashboardBody = document.getElementById("dashboard-body");
const btnLogout = document.getElementById("btn-logout");
const tableBody = document.getElementById("table-body-admin");
const formModal = document.getElementById("form-modal");
const modalContent = document.getElementById("modal-content");
const btnTambahData = document.getElementById("btn-tambah-data");
const btnCloseModal = document.getElementById("btn-close-modal");
const btnCancel = document.getElementById("btn-cancel");
const adminForm = document.getElementById("admin-form");

// Variabel Global untuk melacak Mode Edit
let editModeId = null; 
let originalCollectionType = null; // TAMBAHAN: Mengingat laci asal data
let ongoingCache = []; // Salinan data Ongoing (untuk panel Atur Urutan dan penempatan event baru)
let arsipCache = [];   // Salinan data Arsip

onAuthStateChanged(auth, (user) => {
    if (user) {
        dashboardBody.classList.remove("hidden");
        loadDashboardTable(); 
    } else {
        window.location.href = "admin-login.html";
    }
});

async function loadDashboardTable() {
    tableBody.innerHTML = ""; 
    ongoingCache = [];
    arsipCache = [];
    try {
        const ongoingSnap = await getDocs(collection(db, "ongoing_competitions"));
        ongoingSnap.forEach((doc) => {
            const data = doc.data();
            ongoingCache.push({ id: doc.id, title: data.title, status: data.status, urutan: data.urutan });
            renderTableRow(doc.id, "Ongoing", data.title, (data.status || "") + (data.urutan ? " | Urutan " + data.urutan : ""), "bg-blue-900 text-blue-300 border-blue-700");
        });

        const arsipSnap = await getDocs(collection(db, "completed_projects"));
        arsipSnap.forEach((doc) => {
            const data = doc.data();
            arsipCache.push({ id: doc.id, title: data.title, date: data.date, order: data.order });
            renderTableRow(doc.id, "Arsip", data.title, data.date, "bg-emerald-900 text-emerald-300 border-emerald-700");
        });
    } catch (error) {
        console.error("Gagal memuat tabel:", error);
    }
    initOrderPanel();
}

// -------------------------------------------------------------
// FUNGSI BARU: RENDER TABEL & TOMBOL EDIT
// -------------------------------------------------------------
function renderTableRow(id, type, title, statusDate, badgeClass) {
    const tr = document.createElement("tr");
    tr.className = "hover:bg-gray-800 transition duration-150";
    const collectionType = type === "Ongoing" ? "ongoing_competitions" : "completed_projects";
    const safeTitle = title || "Tanpa Judul";

    // Semua data dari Firestore dimasukkan lewat textContent dan addEventListener
    // (bukan onclick inline), agar judul bertanda petik tidak merusak tombol dan tidak ada celah XSS.
    const tdType = document.createElement("td");
    tdType.className = "p-5 border-b border-gray-700";
    const badge = document.createElement("span");
    badge.className = `${badgeClass} border text-xs px-2.5 py-1 rounded font-bold uppercase tracking-wider`;
    badge.textContent = type;
    tdType.appendChild(badge);

    const tdTitle = document.createElement("td");
    tdTitle.className = "p-5 border-b border-gray-700 font-bold text-white text-base";
    tdTitle.textContent = safeTitle;

    const tdStatus = document.createElement("td");
    tdStatus.className = "p-5 border-b border-gray-700 text-gray-400 text-sm";
    tdStatus.textContent = statusDate || "-";

    const tdActions = document.createElement("td");
    tdActions.className = "p-5 border-b border-gray-700 text-center";

    const btnEdit = document.createElement("button");
    btnEdit.type = "button";
    btnEdit.className = "text-blue-400 hover:text-white bg-blue-900 bg-opacity-30 hover:bg-blue-600 p-2 rounded transition mx-1";
    btnEdit.title = "Edit Data";
    btnEdit.innerHTML = '<i class="fas fa-edit"></i>';
    btnEdit.addEventListener("click", () => window.editData(id, collectionType));

    const btnDelete = document.createElement("button");
    btnDelete.type = "button";
    btnDelete.className = "text-red-400 hover:text-white bg-red-900 bg-opacity-30 hover:bg-red-600 p-2 rounded transition mx-1";
    btnDelete.title = "Hapus Data";
    btnDelete.innerHTML = '<i class="fas fa-trash-alt"></i>';
    btnDelete.addEventListener("click", () => window.deleteData(id, collectionType, safeTitle));

    tdActions.append(btnEdit, btnDelete);
    tr.append(tdType, tdTitle, tdStatus, tdActions);
    tableBody.appendChild(tr);
}

// -------------------------------------------------------------
// FUNGSI BARU: TARIK DATA LAMA UNTUK DI-EDIT (REVISI)
// -------------------------------------------------------------
window.editData = async (id, collectionType) => {
    editModeId = id; 
    originalCollectionType = collectionType; 
    document.getElementById("modal-title").innerHTML = '<i class="fas fa-edit mr-2"></i> Edit Event';
    
    try {
        const docRef = doc(db, collectionType, id);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
            const data = docSnap.data();
            
            // Set dropdown tipe laci lalu sesuaikan form UI-nya secara dinamis
            document.getElementById("input-koleksi").value = collectionType;
            toggleDynamicFields(); 
            
            // Isi Field Umum (Berlaku untuk Ongoing & Arsip)
            document.getElementById("input-title").value = data.title || "";
            document.getElementById("input-kemitraan").value = data.kemitraan === "official" ? "official" : "medpart";
            document.getElementById("input-halaman-url").value = data.halaman_url || "";
            document.getElementById("input-image-urls").value = Array.isArray(data.image_urls) ? data.image_urls.join("\n") : (data.image_urls || "");
            document.getElementById("input-sorotan").value = data.sorotan === "exclusive" ? "exclusive" : "";
            document.getElementById("input-modal-theme").value = data.modal_theme || data.desc || "";
            
            // Isi Instagram jika ada
            if(document.getElementById("input-ig1-handle")) document.getElementById("input-ig1-handle").value = data.ig1_handle || "";
            if(document.getElementById("input-ig1-url")) document.getElementById("input-ig1-url").value = data.ig1_url || "";
            if(document.getElementById("input-ig2-handle")) document.getElementById("input-ig2-handle").value = data.ig2_handle || "";
            if(document.getElementById("input-ig2-url")) document.getElementById("input-ig2-url").value = data.ig2_url || "";
            
            if (collectionType === "ongoing_competitions") {
                // Isi Field Khusus Ongoing
                document.getElementById("input-status-ongoing").value = data.status || "Pendaftaran Buka";
                document.getElementById("input-logo").value = data.image_url || ""; 
                document.getElementById("input-modal-logo1").value = data.modal_logo1 || ""; 
                document.getElementById("input-modal-logo2").value = data.modal_logo2 || ""; 
                document.getElementById("input-tag").value = data.tag || "";
                document.getElementById("input-price").value = data.price || "";
                document.getElementById("input-team").value = data.team_type || "";
                document.getElementById("input-modal-syarat").value = data.modal_syarat || "";
                document.getElementById("input-modal-timeline").value = data.modal_timeline || "";
                document.getElementById("input-modal-benefit").value = data.modal_benefit || "";
                document.getElementById("input-modal-contact").value = data.modal_contact || "";
                document.getElementById("input-guidebook").value = data.modal_guidebook || "";
                document.getElementById("input-daftar").value = data.modal_daftar || "";
            } else {
                // Isi Field Khusus Arsip
                document.getElementById("input-date-arsip").value = data.date || "";
                document.getElementById("input-logo-arsip1").value = data.logo1_url || "";
                if(document.getElementById("input-logo-arsip2")) document.getElementById("input-logo-arsip2").value = data.logo2_url || "";
                
                if(document.getElementById("input-stat1-num")) document.getElementById("input-stat1-num").value = data.stat1_num || "";
                if(document.getElementById("input-stat1-label")) document.getElementById("input-stat1-label").value = data.stat1_label || "";
                if(document.getElementById("input-stat2-num")) document.getElementById("input-stat2-num").value = data.stat2_num || "";
                if(document.getElementById("input-stat2-label")) document.getElementById("input-stat2-label").value = data.stat2_label || "";
                if(document.getElementById("input-stat3-num")) document.getElementById("input-stat3-num").value = data.stat3_num || "";
                if(document.getElementById("input-stat3-label")) document.getElementById("input-stat3-label").value = data.stat3_label || "";
                if(document.getElementById("input-stat4-num")) document.getElementById("input-stat4-num").value = data.stat4_num || "";
                if(document.getElementById("input-stat4-label")) document.getElementById("input-stat4-label").value = data.stat4_label || "";
            }
            
            // --- TRIGGER LIVE PREVIEW ---
            if (typeof updateImagePreview === "function") updateImagePreview();
            
            openModal(); // Tampilkan Modal!
        }
    } catch (error) {
        console.error("Gagal menarik data untuk diedit:", error);
    }
};

// -------------------------------------------------------------
// FUNGSI BARU: HAPUS DATA (DELETE)
// -------------------------------------------------------------
window.deleteData = async (id, collectionType, title) => {
    // 1. Munculkan peringatan ganda agar tidak salah hapus
    const isConfirmed = confirm(`PERINGATAN!\nApakah Anda yakin ingin menghapus event "${title}" secara permanen?\n\nTindakan ini tidak dapat dibatalkan.`);
    
    if (isConfirmed) {
        try {
            // 2. Tembak perintah hapus ke dokumen spesifik di Firestore
            const docRef = doc(db, collectionType, id);
            await deleteDoc(docRef);
            
            console.log(`SUKSES DELETE! Data "${title}" telah dimusnahkan.`);
            
            // 3. Refresh tabel secara otomatis
            loadDashboardTable(); 
            
        } catch (error) {
            console.error("Gagal menghapus data:", error);
            alert("Terjadi kesalahan sistem saat menghapus data. Cek konsol!");
        }
    }
};

// -------------------------------------------------------------
// FUNGSI: SIMPAN DATA (BISA CREATE ATAU UPDATE)
// -------------------------------------------------------------
if (adminForm) {
    adminForm.addEventListener("submit", async (e) => {
        e.preventDefault(); 
        
        const btnSubmit = adminForm.querySelector('button[type="submit"]');
        const originalText = btnSubmit.innerHTML;
        btnSubmit.innerHTML = '<i class="fas fa-spinner fa-spin mr-1"></i> Menyimpan...';
        btnSubmit.disabled = true;

        try {
            const koleksiTarget = document.getElementById("input-koleksi").value;
            const titleValue = document.getElementById("input-title").value;
            const themeValue = document.getElementById("input-modal-theme").value;
            
            // Ambil Media Sosial Instagram opsional (Handle vs URL) secara Global
            const ig1Handle = document.getElementById("input-ig1-handle") ? document.getElementById("input-ig1-handle").value.trim() : "";
            const ig1Url = document.getElementById("input-ig1-url") ? document.getElementById("input-ig1-url").value.trim() : "";
            const ig2Handle = document.getElementById("input-ig2-handle") ? document.getElementById("input-ig2-handle").value.trim() : "";
            const ig2Url = document.getElementById("input-ig2-url") ? document.getElementById("input-ig2-url").value.trim() : "";
            
            let newData = {
                title: titleValue,
                kemitraan: document.getElementById("input-kemitraan").value === "official" ? "official" : "medpart",
                halaman_url: (document.getElementById("input-halaman-url").value || "").trim(),
                image_urls: (document.getElementById("input-image-urls").value || "").trim(),
                sorotan: document.getElementById("input-sorotan").value === "exclusive" ? "exclusive" : "",
                ig1_handle: ig1Handle,
                ig1_url: ig1Url,
                ig2_handle: ig2Handle,
                ig2_url: ig2Url,
                timestamp: serverTimestamp() 
            };

            // BEDAKAN PAYLOAD BERDASARKAN LACI YANG DIPILIH
            if (koleksiTarget === "ongoing_competitions") {
                const generatedTarget = "modal-" + titleValue.toLowerCase().replace(/[^a-z0-9]/g, "");
                
                const benefitValue = document.getElementById("input-modal-benefit") ? document.getElementById("input-modal-benefit").value : "";
                const contactValue = document.getElementById("input-modal-contact") ? document.getElementById("input-modal-contact").value : "";
                const modalLogo1 = document.getElementById("input-modal-logo1") ? document.getElementById("input-modal-logo1").value : "";
                const modalLogo2 = document.getElementById("input-modal-logo2") ? document.getElementById("input-modal-logo2").value : "";

                // Urutan tampil TIDAK diisi di sini: diatur lewat panel "Atur Urutan" (event baru otomatis masuk paling depan).

                newData = {
                    ...newData,
                    status: document.getElementById("input-status-ongoing").value,
                    image_url: document.getElementById("input-logo").value,
                    modal_logo1: modalLogo1,
                    modal_logo2: modalLogo2,
                    tag: document.getElementById("input-tag").value,
                    price: document.getElementById("input-price").value,
                    team_type: document.getElementById("input-team").value,
                    modal_target: generatedTarget,
                    modal_title: titleValue,
                    modal_theme: themeValue,
                    modal_syarat: document.getElementById("input-modal-syarat").value,
                    modal_timeline: document.getElementById("input-modal-timeline").value,
                    modal_benefit: benefitValue,
                    modal_contact: contactValue,
                    modal_guidebook: document.getElementById("input-guidebook").value,
                    modal_daftar: document.getElementById("input-daftar").value
                };
            } else {
                // Ambil Logo khusus Arsip
                const logoArsip1 = document.getElementById("input-logo-arsip1") ? document.getElementById("input-logo-arsip1").value : "";
                const logoArsip2 = document.getElementById("input-logo-arsip2") ? document.getElementById("input-logo-arsip2").value : "";
                const dateArsip = document.getElementById("input-date-arsip") ? document.getElementById("input-date-arsip").value : "";

                // Ambil Media Sosial Instagram opsional (Handle vs URL)
                const ig1Handle = document.getElementById("input-ig1-handle") ? document.getElementById("input-ig1-handle").value.trim() : "";
                const ig1Url = document.getElementById("input-ig1-url") ? document.getElementById("input-ig1-url").value.trim() : "";
                const ig2Handle = document.getElementById("input-ig2-handle") ? document.getElementById("input-ig2-handle").value.trim() : "";
                const ig2Url = document.getElementById("input-ig2-url") ? document.getElementById("input-ig2-url").value.trim() : "";

                // Ambil statistik opsional
                const getStat = (id) => document.getElementById(id) ? document.getElementById(id).value : "";

                newData = {
                    ...newData,
                    date: dateArsip,
                    logo1_url: logoArsip1,
                    logo2_url: logoArsip2,
                    desc: themeValue,
                    ig1_handle: ig1Handle,
                    ig1_url: ig1Url,
                    ig2_handle: ig2Handle,
                    ig2_url: ig2Url,
                    stat1_num: getStat("input-stat1-num"),
                    stat1_label: getStat("input-stat1-label"),
                    stat2_num: getStat("input-stat2-num"),
                    stat2_label: getStat("input-stat2-label"),
                    stat3_num: getStat("input-stat3-num"),
                    stat3_label: getStat("input-stat3-label"),
                    stat4_num: getStat("input-stat4-num"),
                    stat4_label: getStat("input-stat4-label")
                };
            }

            // LOGIKA PERCABANGAN: CREATE, UPDATE, ATAU MOVE
            if (editModeId && originalCollectionType === koleksiTarget) {
                // JIKA LACI TETAP SAMA: UPDATE (posisi urutan tidak disentuh, ubah lewat panel Atur Urutan)
                const docRef = doc(db, koleksiTarget, editModeId);
                await updateDoc(docRef, newData);
                console.log("SUKSES UPDATE!");
            } else {
                // CREATE BARU atau PINDAH LACI (Ongoing <-> Arsip): ditempatkan di posisi pilihan
                // (default paling depan / paling atas), sisanya digeser rapi dalam satu batch.
                const posEl = document.getElementById("input-posisi");
                const atBack = posEl && posEl.value === "back";
                const isOngoing = koleksiTarget === "ongoing_competitions";
                const field = isOngoing ? "urutan" : "order";
                const siblings = (isOngoing ? sortOngoing(ongoingCache) : sortArsip(arsipCache)).filter((x) => x.id !== editModeId);
                const newRef = doc(collection(db, koleksiTarget));
                const seq = atBack ? [...siblings, { _new: true }] : [{ _new: true }, ...siblings];
                const batch = writeBatch(db);
                seq.forEach((x, i) => {
                    if (x._new) batch.set(newRef, { ...newData, [field]: i + 1 });
                    else if ((isOngoing ? urutanOf(x) : orderOf(x)) !== i + 1) batch.update(doc(db, koleksiTarget, x.id), { [field]: i + 1 });
                });
                if (editModeId) batch.delete(doc(db, originalCollectionType, editModeId));
                await batch.commit();
                console.log(editModeId ? `SUKSES PINDAH DATA DARI ${originalCollectionType} ke ${koleksiTarget}.` : "SUKSES CREATE!");
            }
            
            closeModal();
            loadDashboardTable();

        } catch (error) {
            console.error("Gagal menyimpan data:", error);
            alert("Terjadi kesalahan. Cek konsol!");
        } finally {
            btnSubmit.innerHTML = originalText;
            btnSubmit.disabled = false;
        }
    });
}

// -------------------------------------------------------------
// FUNGSI: KONTROL MODAL (DENGAN RESET MODE EDIT & DYNAMIC FIELDS)
// -------------------------------------------------------------
const inputKoleksi = document.getElementById("input-koleksi");

// Fungsi saklar: Menampilkan field yang sesuai dengan tipe laci
function toggleDynamicFields() {
    if (!inputKoleksi) return;
    const colValue = inputKoleksi.value;
    const ongoingElements = document.querySelectorAll(".ongoing-only");
    const arsipElements = document.querySelectorAll(".arsip-only");

    if (colValue === "completed_projects") {
        // Jika Arsip: Sembunyikan Ongoing, Tampilkan Arsip
        ongoingElements.forEach(el => el.style.display = "none");
        arsipElements.forEach(el => el.style.display = "block");
    } else {
        // Jika Ongoing: Tampilkan Ongoing, Sembunyikan Arsip
        ongoingElements.forEach(el => el.style.display = "block");
        arsipElements.forEach(el => el.style.display = "none");
    }

    // Pilihan posisi hanya untuk event baru atau event yang dipindah laci; edit biasa tidak mengubah posisi
    const posisiWrap = document.getElementById("posisi-wrap");
    const posisiHint = document.getElementById("posisi-hint");
    if (posisiWrap) {
        const placing = !editModeId || originalCollectionType !== colValue;
        posisiWrap.style.display = placing ? "block" : "none";
        if (posisiHint) posisiHint.style.display = placing ? "none" : "block";
    }
}

// Pasang mata-mata saat dropdown di-klik/berubah nilainya
if (inputKoleksi) {
    inputKoleksi.addEventListener("change", toggleDynamicFields);
}

function openModal() {
    toggleDynamicFields(); // Pastikan form langsung menyesuaikan saat modal baru terbuka
    formModal.classList.remove("hidden");
    setTimeout(() => {
        formModal.classList.remove("opacity-0");
        modalContent.classList.remove("scale-95");
        modalContent.classList.add("scale-100");
    }, 10);
}

function closeModal() {
    formModal.classList.add("opacity-0");
    modalContent.classList.remove("scale-100");
    modalContent.classList.add("scale-95");
    
    setTimeout(() => {
        formModal.classList.add("hidden");
        adminForm.reset(); 
        
        // RESET MODE EDIT KEMBALI KE CREATE!
        editModeId = null; 
        originalCollectionType = null; // Bersihkan memori laci asal
        document.getElementById("modal-title").innerHTML = '<i class="fas fa-edit mr-2"></i> Form Event Baru';
        
        // --- TRIGGER LIVE PREVIEW RESET ---
        if (typeof updateImagePreview === "function") updateImagePreview();
        
    }, 300);
}

if(btnTambahData) btnTambahData.addEventListener("click", () => {
    // Pastikan saat klik tambah baru, mode edit mati
    editModeId = null; 
    document.getElementById("modal-title").innerHTML = '<i class="fas fa-edit mr-2"></i> Form Event Baru';
    openModal();
});
if(btnCloseModal) btnCloseModal.addEventListener("click", closeModal);
if(btnCancel) btnCancel.addEventListener("click", closeModal);

// -------------------------------------------------------------
// FUNGSI LOGOUT
// -------------------------------------------------------------
if (btnLogout) {
    btnLogout.addEventListener("click", () => {
        signOut(auth).catch((error) => console.error("Gagal logout:", error));
    });
}

// =============================================================
// FUNGSI KHUSUS: LIVE SEARCH & FILTER TABEL
// =============================================================
const searchInput = document.getElementById("search-input");
const filterStatus = document.getElementById("filter-status");

function filterTable() {
    const searchTerm = searchInput.value.toLowerCase();
    const filterValue = filterStatus.value;
    const rows = document.querySelectorAll("#table-body-admin tr");

    rows.forEach(row => {
        // Abaikan baris loading jika ada
        if (row.cells.length < 4) return;

        // Ambil data Tipe (Ongoing/Arsip) dan Judul dari tabel HTML
        const tipe = row.cells[0].textContent.trim().toUpperCase();
        const judul = row.cells[1].textContent.toLowerCase();

        // Cek kecocokan teks dan dropdown
        const matchSearch = judul.includes(searchTerm);
        const matchFilter = filterValue === "ALL" || tipe === filterValue;

        if (matchSearch && matchFilter) {
            row.style.display = ""; // Tampilkan
        } else {
            row.style.display = "none"; // Sembunyikan
        }
    });
}

// Pasang mata-mata ke input dan dropdown
if(searchInput) searchInput.addEventListener("input", filterTable);
if(filterStatus) filterStatus.addEventListener("change", filterTable);

// =============================================================
// FUNGSI KHUSUS: LIVE IMAGE PREVIEW (SISTEM ANTI TYPO)
// =============================================================
const inputLogo = document.getElementById("input-logo");
const imagePreview = document.getElementById("image-preview");
const previewPlaceholder = document.getElementById("preview-placeholder");

window.updateImagePreview = () => {
    if (!inputLogo || !imagePreview || !previewPlaceholder) return;
    
    const url = inputLogo.value.trim();
    
    // Reset style placeholder ke kondisi normal
    previewPlaceholder.innerHTML = '<i class="fas fa-image text-2xl block mb-1"></i><span class="text-xs font-medium">Preview Poster Visual</span>';
    previewPlaceholder.classList.remove("text-red-500");
    
    if (url !== "") {
        imagePreview.src = url;
        imagePreview.classList.remove("hidden");
        previewPlaceholder.classList.add("hidden");
    } else {
        imagePreview.src = "";
        imagePreview.classList.add("hidden");
        previewPlaceholder.classList.remove("hidden");
    }
};

// Jika URL ternyata typo/salah, tampilkan peringatan error merah
if(imagePreview) {
    imagePreview.onerror = () => {
        imagePreview.classList.add("hidden");
        previewPlaceholder.innerHTML = '<i class="fas fa-broken-image text-2xl block mb-1 text-red-500 text-center"></i><span class="text-red-500 font-bold text-xs">URL Gambar Rusak/Typo!</span>';
        previewPlaceholder.classList.remove("hidden");
        previewPlaceholder.classList.add("text-red-500");
    };
}

// Pasang mata-mata saat admin mengetik (typing event)
if(inputLogo) inputLogo.addEventListener("input", updateImagePreview);

// =============================================================
// FUNGSI KHUSUS: MASTER CONTROL PENGATURAN WEBSITE (GLOBAL)
// =============================================================

const btnEditTentang = document.getElementById("btn-edit-tentang");
const modalTentang = document.getElementById("modal-tentang");
const contentTentang = document.getElementById("content-tentang");
const formTentang = document.getElementById("form-tentang");
const btnCloseTentang = document.getElementById("btn-close-tentang");
const btnCancelTentang = document.getElementById("btn-cancel-tentang");

// Tangkap semua input
const inHeroTitle = document.getElementById("input-hero-title");
const inHeroDesc = document.getElementById("input-hero-desc");
const inTentang = document.getElementById("input-deskripsi-tentang");
const inImpactDesc = document.getElementById("input-impact-desc");
const inStat1Num = document.getElementById("input-global-stat1-num");
const inStat1Label = document.getElementById("input-global-stat1-label");
const inStat2Num = document.getElementById("input-global-stat2-num");
const inStat2Label = document.getElementById("input-global-stat2-label");
const inStat3Num = document.getElementById("input-global-stat3-num");
const inStat3Label = document.getElementById("input-global-stat3-label");
const inLayananDesc = document.getElementById("input-layanan-desc");
const inWa = document.getElementById("input-wa");
const inEmail = document.getElementById("input-email");
const inIg = document.getElementById("input-ig");

async function openModalPengaturan() {
    modalTentang.classList.remove("hidden");
    setTimeout(() => {
        modalTentang.classList.remove("opacity-0");
        contentTentang.classList.remove("scale-95");
        contentTentang.classList.add("scale-100");
    }, 10);

    // Ambil data dari Firestore
    try {
        const docRef = doc(db, "web_content", "pengaturan_global");
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
            const data = docSnap.data();
            inHeroTitle.value = data.hero_title || "";
            inHeroDesc.value = data.hero_desc || "";
            inTentang.value = data.tentang_desc || "";
            inImpactDesc.value = data.impact_desc || "";
            inStat1Num.value = data.stat1_num || "";
            inStat1Label.value = data.stat1_label || "";
            inStat2Num.value = data.stat2_num || "";
            inStat2Label.value = data.stat2_label || "";
            inStat3Num.value = data.stat3_num || "";
            inStat3Label.value = data.stat3_label || "";
            inLayananDesc.value = data.layanan_desc || "";
            inWa.value = data.kontak_wa || "";
            inEmail.value = data.kontak_email || "";
            inIg.value = data.kontak_ig || "";
        }
    } catch (error) {
        console.error("Gagal menarik data Pengaturan:", error);
    }
}

function closeModalPengaturan() {
    modalTentang.classList.add("opacity-0");
    contentTentang.classList.remove("scale-100");
    contentTentang.classList.add("scale-95");
    setTimeout(() => { modalTentang.classList.add("hidden"); formTentang.reset(); }, 300);
}

if (formTentang) {
    formTentang.addEventListener("submit", async (e) => {
        e.preventDefault();
        const btnSubmit = formTentang.querySelector('button[type="submit"]');
        const originalText = btnSubmit.innerHTML;
        btnSubmit.innerHTML = '<i class="fas fa-spinner fa-spin mr-1"></i> Menyimpan...';
        btnSubmit.disabled = true;

        try {
            const docRef = doc(db, "web_content", "pengaturan_global");
            // Kumpulkan semua data jadi satu objek JSON rapi
            const payload = {
                hero_title: inHeroTitle.value,
                hero_desc: inHeroDesc.value,
                tentang_desc: inTentang.value,
                impact_desc: inImpactDesc.value,
                stat1_num: inStat1Num.value,
                stat1_label: inStat1Label.value,
                stat2_num: inStat2Num.value,
                stat2_label: inStat2Label.value,
                stat3_num: inStat3Num.value,
                stat3_label: inStat3Label.value,
                layanan_desc: inLayananDesc.value,
                kontak_wa: inWa.value,
                kontak_email: inEmail.value,
                kontak_ig: inIg.value,
                last_updated: serverTimestamp()
            };

            await setDoc(docRef, payload, { merge: true });
            console.log("SUKSES! Pengaturan Global tersimpan.");
            closeModalPengaturan();
            alert("Pengaturan website berhasil diperbarui!");
        } catch (error) {
            console.error("Gagal menyimpan Pengaturan:", error);
            alert("Terjadi kesalahan sistem. Cek konsol!");
        } finally {
            btnSubmit.innerHTML = originalText;
            btnSubmit.disabled = false;
        }
    });
}

if(btnEditTentang) btnEditTentang.addEventListener("click", openModalPengaturan);
if(btnCloseTentang) btnCloseTentang.addEventListener("click", closeModalPengaturan);
if(btnCancelTentang) btnCancelTentang.addEventListener("click", closeModalPengaturan);

// =============================================================
// PANEL "ATUR URUTAN" (drag and drop + tombol naik/turun), tanpa mengetik angka
//  - Ongoing: posisi 1 = paling kiri di beranda  (field "urutan")
//  - Arsip  : posisi 1 = paling atas di beranda  (field "order"), jadi yang terbaru ditaruh di atas
// Penomoran ditulis otomatis (1..n) untuk semua event sekaligus, tidak ada lagi angka yang bentrok.
// =============================================================
const orderWork = { ongoing: [], arsip: [] };
const ORDER_LISTS = {
    ongoing: { el: "order-list-ongoing", col: "ongoing_competitions", field: "urutan" },
    arsip: { el: "order-list-arsip", col: "completed_projects", field: "order" }
};
let dragSrc = null; // { key, id }

function orderBase(key) {
    return key === "ongoing" ? sortOngoing(ongoingCache) : sortArsip(arsipCache);
}

function orderDirty(key) {
    const base = orderBase(key).map((x) => x.id);
    return base.length !== orderWork[key].length || base.some((id, i) => id !== orderWork[key][i].id);
}

function initOrderPanel() {
    ["ongoing", "arsip"].forEach((key) => { orderWork[key] = orderBase(key).map((x) => ({ ...x })); });
    renderOrderPanel();
}

function moveOrderItem(key, from, to) {
    const arr = orderWork[key];
    if (from === to || from < 0 || to < 0 || from >= arr.length || to >= arr.length) return;
    const [item] = arr.splice(from, 1);
    arr.splice(to, 0, item);
    renderOrderPanel(item.id);
}

function renderOrderPanel(focusId) {
    ["ongoing", "arsip"].forEach((key) => {
        const cfg = ORDER_LISTS[key];
        const list = document.getElementById(cfg.el);
        if (!list) return;
        list.replaceChildren();
        const arr = orderWork[key];
        if (arr.length === 0) {
            const empty = document.createElement("li");
            empty.className = "text-sm text-gray-500 py-2";
            empty.textContent = key === "ongoing" ? "Belum ada event Ongoing." : "Belum ada event Arsip.";
            list.appendChild(empty);
        }
        arr.forEach((item, i) => {
            const li = document.createElement("li");
            li.className = "order-item flex items-center gap-3 rounded-lg border border-gray-600 bg-gray-800 px-3 py-2";
            li.draggable = true;
            li.dataset.id = item.id;

            const grip = document.createElement("span");
            grip.className = "shrink-0 text-gray-500 cursor-grab select-none text-lg leading-none";
            grip.setAttribute("aria-hidden", "true");
            grip.textContent = "\u22EE\u22EE";

            const pos = document.createElement("span");
            pos.className = "shrink-0 w-7 h-7 rounded-full bg-yellow-500 text-black text-xs font-bold flex items-center justify-center";
            pos.textContent = String(i + 1);

            const box = document.createElement("div");
            box.className = "min-w-0 flex-1";
            const t = document.createElement("div");
            t.className = "text-sm font-bold text-white truncate";
            t.textContent = item.title || "Tanpa Judul";
            const meta = document.createElement("div");
            meta.className = "text-xs text-gray-400 truncate";
            meta.textContent = key === "ongoing" ? (item.status || "Tanpa status") : (item.date || "Tanpa tanggal");
            box.append(t, meta);

            const mkBtn = (label, text, disabled, handler) => {
                const b = document.createElement("button");
                b.type = "button";
                b.className = "shrink-0 w-9 h-9 rounded-md bg-gray-700 hover:bg-gray-600 text-white text-sm disabled:opacity-30 disabled:cursor-not-allowed";
                b.setAttribute("aria-label", label + ": " + (item.title || "event"));
                b.textContent = text;
                b.disabled = disabled;
                b.dataset.act = text;
                b.addEventListener("click", handler);
                return b;
            };
            const up = mkBtn("Naikkan", "\u25B2", i === 0, () => moveOrderItem(key, i, i - 1));
            const down = mkBtn("Turunkan", "\u25BC", i === arr.length - 1, () => moveOrderItem(key, i, i + 1));
            li.append(grip, pos, box, up, down);

            // Drag and drop (desktop). Di HP gunakan tombol naik/turun.
            li.addEventListener("dragstart", (e) => {
                dragSrc = { key, id: item.id };
                li.classList.add("opacity-40");
                if (e.dataTransfer) { e.dataTransfer.effectAllowed = "move"; try { e.dataTransfer.setData("text/plain", item.id); } catch (err) {} }
            });
            li.addEventListener("dragend", () => {
                dragSrc = null;
                li.classList.remove("opacity-40");
                list.querySelectorAll(".order-item").forEach((x) => x.classList.remove("border-t-yellow-400", "border-b-yellow-400", "border-t-4", "border-b-4"));
            });
            li.addEventListener("dragover", (e) => {
                if (!dragSrc || dragSrc.key !== key) return;
                e.preventDefault();
                const r = li.getBoundingClientRect();
                const before = e.clientY < r.top + r.height / 2;
                li.classList.toggle("border-t-4", before); li.classList.toggle("border-t-yellow-400", before);
                li.classList.toggle("border-b-4", !before); li.classList.toggle("border-b-yellow-400", !before);
                li.dataset.drop = before ? "before" : "after";
            });
            li.addEventListener("dragleave", () => {
                li.classList.remove("border-t-yellow-400", "border-b-yellow-400", "border-t-4", "border-b-4");
            });
            li.addEventListener("drop", (e) => {
                if (!dragSrc || dragSrc.key !== key) return;
                e.preventDefault();
                const from = arr.findIndex((x) => x.id === dragSrc.id);
                let to = i + (li.dataset.drop === "after" ? 1 : 0);
                if (from < to) to -= 1;
                dragSrc = null;
                moveOrderItem(key, from, to);
            });
            list.appendChild(li);
        });

        const dirty = orderDirty(key);
        const status = document.getElementById("order-status-" + key);
        const save = document.getElementById("order-save-" + key);
        const reset = document.getElementById("order-reset-" + key);
        if (status) {
            const stored = orderBase(key).some((x) => (key === "ongoing" ? urutanOf(x) !== null : orderOf(x) !== 99));
            status.textContent = dirty ? "Urutan diubah, belum disimpan." : (stored || arr.length < 2 ? "Urutan tersimpan." : "Belum ada urutan tersimpan, susunan masih otomatis.");
            status.className = "text-xs " + (dirty ? "text-yellow-400" : "text-gray-500");
        }
        if (save) save.disabled = !dirty;
        if (reset) reset.disabled = !dirty;
    });
    if (focusId) {
        const target = document.querySelector('.order-item[data-id="' + focusId + '"]');
        if (target) target.scrollIntoView({ block: "nearest" });
    }
}

async function saveOrder(key) {
    const cfg = ORDER_LISTS[key];
    const save = document.getElementById("order-save-" + key);
    const status = document.getElementById("order-status-" + key);
    if (save) { save.disabled = true; save.textContent = "Menyimpan..."; }
    try {
        const batch = writeBatch(db);
        let n = 0;
        orderWork[key].forEach((item, i) => {
            const current = key === "ongoing" ? urutanOf(item) : (item.order === undefined || item.order === null || item.order === "" ? null : Number(item.order));
            if (current !== i + 1) { batch.update(doc(db, cfg.col, item.id), { [cfg.field]: i + 1 }); n++; }
        });
        if (n > 0) await batch.commit();
        if (status) { status.textContent = "Urutan tersimpan."; status.className = "text-xs text-emerald-400"; }
        await loadDashboardTable();
    } catch (error) {
        console.error("Gagal menyimpan urutan:", error);
        alert("Urutan gagal disimpan. Cek konsol (kemungkinan izin Firestore).");
    } finally {
        if (save) save.textContent = "Simpan Urutan";
        renderOrderPanel();
    }
}

["ongoing", "arsip"].forEach((key) => {
    const save = document.getElementById("order-save-" + key);
    const reset = document.getElementById("order-reset-" + key);
    if (save) save.addEventListener("click", () => saveOrder(key));
    if (reset) reset.addEventListener("click", () => initOrderPanel());
});
