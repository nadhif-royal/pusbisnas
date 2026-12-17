// ==============================================
// FIREBASE ADMIN DASHBOARD SCRIPT (CRUD LENGKAP)
// ==============================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.18.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js";
// Tambahan: doc, getDoc, dan updateDoc untuk fitur Edit
import { getFirestore, collection, getDocs, addDoc, updateDoc, deleteDoc, doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js";
import { sortOngoing, urutanOf } from "./ongoing-order.js";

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
let ongoingCache = []; // Salinan data Ongoing untuk panel preview urutan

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
            renderTableRow(doc.id, "Arsip", data.title, data.date, "bg-emerald-900 text-emerald-300 border-emerald-700");
        });
    } catch (error) {
        console.error("Gagal memuat tabel:", error);
    }
    renderOrderPreview();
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
            document.getElementById("input-modal-theme").value = data.modal_theme || data.desc || "";
            
            // Isi Instagram jika ada
            if(document.getElementById("input-ig1-handle")) document.getElementById("input-ig1-handle").value = data.ig1_handle || "";
            if(document.getElementById("input-ig1-url")) document.getElementById("input-ig1-url").value = data.ig1_url || "";
            if(document.getElementById("input-ig2-handle")) document.getElementById("input-ig2-handle").value = data.ig2_handle || "";
            if(document.getElementById("input-ig2-url")) document.getElementById("input-ig2-url").value = data.ig2_url || "";
            
            if (collectionType === "ongoing_competitions") {
                // Isi Field Khusus Ongoing
                document.getElementById("input-status-ongoing").value = data.status || "Pendaftaran Buka";
                const inputUrutan = document.getElementById("input-urutan");
                if (inputUrutan) inputUrutan.value = (data.urutan === undefined || data.urutan === null) ? "" : data.urutan;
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
                document.getElementById("input-order").value = (data.order !== undefined && data.order !== null) ? data.order : "";
                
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

                // Urutan tampil di beranda (1 = paling kiri). Kosong = otomatis menurut status.
                const urutanEl = document.getElementById("input-urutan");
                const urutanParsed = urutanEl ? parseInt(urutanEl.value, 10) : NaN;
                const urutanValue = Number.isFinite(urutanParsed) && urutanParsed > 0 ? urutanParsed : null;

                newData = {
                    ...newData,
                    status: document.getElementById("input-status-ongoing").value,
                    urutan: urutanValue,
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
                // Ambil urutan dan pastikan itu Integer
                const orderInput = document.getElementById("input-order");
                const orderValue = orderInput && orderInput.value !== "" ? parseInt(orderInput.value) : 99;
                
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
                    order: orderValue,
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
            if (editModeId) {
                if (originalCollectionType === koleksiTarget) {
                    // JIKA LACI TETAP SAMA: UPDATE
                    const docRef = doc(db, koleksiTarget, editModeId);
                    await updateDoc(docRef, newData);
                    console.log("SUKSES UPDATE!");
                } else {
                    // JIKA PINDAH LACI (Ongoing -> Arsip): MOVE DATA
                    await addDoc(collection(db, koleksiTarget), newData);
                    const oldDocRef = doc(db, originalCollectionType, editModeId);
                    await deleteDoc(oldDocRef);
                    console.log(`SUKSES PINDAH DATA DARI ${originalCollectionType} ke ${koleksiTarget}.`);
                }
            } else {
                // JIKA BUKAN MODE EDIT: CREATE BARU
                await addDoc(collection(db, koleksiTarget), newData);
                console.log("SUKSES CREATE!");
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
// PREVIEW URUTAN "ONGOING COMPETITIONS" (kiri ke kanan, sama persis dengan beranda)
// Memakai sortOngoing() yang sama dengan js/cms.js. Saat form terbuka, kartu yang sedang
// ditambah/diedit ikut dihitung memakai nilai yang sedang diketik (ditandai "belum disimpan").
// =============================================================
function formIsOpen() {
    return formModal && !formModal.classList.contains("hidden") && !formModal.classList.contains("opacity-0");
}

function buildPreviewItems() {
    let items = ongoingCache.map((x) => ({ ...x }));
    if (!formIsOpen() || !inputKoleksi) return items;

    const toOngoing = inputKoleksi.value === "ongoing_competitions";
    const titleEl = document.getElementById("input-title");
    const statusEl = document.getElementById("input-status-ongoing");
    const urutanEl = document.getElementById("input-urutan");
    const typedTitle = titleEl ? titleEl.value.trim() : "";
    const parsed = urutanEl ? parseInt(urutanEl.value, 10) : NaN;
    const pending = {
        title: typedTitle,
        status: statusEl ? statusEl.value : "",
        urutan: Number.isFinite(parsed) && parsed > 0 ? parsed : null,
        _editing: true
    };

    const idx = (editModeId && originalCollectionType === "ongoing_competitions")
        ? items.findIndex((x) => x.id === editModeId) : -1;

    if (idx >= 0) {
        if (toOngoing) {
            const saved = items[idx];
            const merged = { ...saved, ...pending, title: typedTitle || saved.title };
            // Hanya ditandai "belum disimpan" bila memang ada yang berubah dari data tersimpan
            merged._draft = merged.title !== saved.title || merged.status !== saved.status || urutanOf(merged) !== urutanOf(saved);
            items[idx] = merged;
        }
        else items.splice(idx, 1); // sedang dipindah ke Arsip
    } else if (toOngoing) {
        items.push({ id: "__draft__", ...pending, title: typedTitle || "(Event baru)", _new: true, _draft: true });
    }
    return items;
}

function renderOrderPreview() {
    const list = document.getElementById("order-preview-list");
    const warn = document.getElementById("order-preview-warn");
    if (!list || !warn) return;

    const sorted = sortOngoing(buildPreviewItems());
    list.replaceChildren();
    warn.replaceChildren();

    if (sorted.length === 0) {
        const empty = document.createElement("li");
        empty.className = "text-sm text-gray-500";
        empty.textContent = "Belum ada event Ongoing.";
        list.appendChild(empty);
        renderMiniPreview(sorted);
        return;
    }

    sorted.forEach((item, i) => {
        const li = document.createElement("li");
        const u = urutanOf(item);
        li.className = "flex items-center gap-3 rounded-lg border px-3 py-2 bg-gray-800 " +
            (item._editing ? "border-yellow-400 ring-2 ring-yellow-400/60" : "border-gray-600");

        const pos = document.createElement("span");
        pos.className = "shrink-0 w-7 h-7 rounded-full bg-yellow-500 text-black text-xs font-bold flex items-center justify-center";
        pos.textContent = String(i + 1);
        pos.title = "Posisi dari kiri";

        const box = document.createElement("div");
        box.className = "min-w-0";
        const t = document.createElement("div");
        t.className = "text-sm font-bold text-white truncate max-w-[220px]";
        t.textContent = item.title || "Tanpa Judul";
        const meta = document.createElement("div");
        meta.className = "text-xs text-gray-400";
        meta.textContent = (item.status || "Tanpa status") + " | " + (u !== null ? "Urutan " + u : "Otomatis");
        box.append(t, meta);

        li.append(pos, box);
        if (item._draft) {
            const tag = document.createElement("span");
            tag.className = "shrink-0 text-[10px] uppercase tracking-wider font-bold text-yellow-300";
            tag.textContent = item._new ? "Baru, belum disimpan" : "Belum disimpan";
            li.appendChild(tag);
        }
        list.appendChild(li);
    });

    renderMiniPreview(sorted);

    // Catatan dan peringatan
    const notes = [];
    const byNumber = new Map();
    sorted.forEach((x) => {
        const u = urutanOf(x);
        if (u === null) return;
        if (!byNumber.has(u)) byNumber.set(u, []);
        byNumber.get(u).push(x.title || "Tanpa Judul");
    });
    byNumber.forEach((titles, u) => {
        if (titles.length > 1) {
            notes.push({ warn: true, text: "Urutan " + u + " dipakai " + titles.length + " event (" + titles.join(", ") + "). Sesama angka disusun menurut status, jadi beri angka berbeda agar pasti." });
        }
    });
    const manual = sorted.filter((x) => urutanOf(x) !== null).length;
    const auto = sorted.length - manual;
    if (manual === 0) notes.push({ warn: false, text: "Belum ada event yang diberi urutan, susunan mengikuti status secara otomatis." });
    else if (auto > 0) notes.push({ warn: false, text: auto + " event tanpa urutan selalu tampil setelah event yang berurutan." });

    notes.forEach((n) => {
        const p = document.createElement("p");
        p.className = n.warn ? "text-yellow-400" : "text-gray-500";
        p.textContent = (n.warn ? "Perhatian: " : "Catatan: ") + n.text;
        warn.appendChild(p);
    });
}

// Versi ringkas di dalam form (modal menutupi panel utama saat form terbuka)
function renderMiniPreview(sorted) {
    const box = document.getElementById("order-preview-mini");
    if (!box) return;
    box.replaceChildren();
    const pos = sorted.findIndex((x) => x._editing);
    const head = document.createElement("p");
    head.className = "text-gray-300 mb-2";
    head.textContent = pos >= 0
        ? "Posisi kartu ini di beranda: " + (pos + 1) + " dari " + sorted.length + " (dihitung dari kiri)."
        : "Susunan Ongoing di beranda dari kiri ke kanan:";
    const ol = document.createElement("ol");
    ol.className = "flex flex-wrap gap-2";
    sorted.forEach((x, i) => {
        const li = document.createElement("li");
        li.className = "rounded px-2 py-1 border " + (x._editing ? "border-yellow-400 bg-yellow-500 text-black font-bold" : "border-gray-600 text-gray-300");
        li.textContent = (i + 1) + ". " + (x.title || "Tanpa Judul");
        ol.appendChild(li);
    });
    box.append(head, ol);
}

// Perbarui preview saat form diketik, status/koleksi diganti, atau modal dibuka/ditutup
if (adminForm) {
    adminForm.addEventListener("input", renderOrderPreview);
    adminForm.addEventListener("change", renderOrderPreview);
}
if (formModal && typeof MutationObserver !== "undefined") {
    new MutationObserver(renderOrderPreview).observe(formModal, { attributes: true, attributeFilter: ["class"] });
}
