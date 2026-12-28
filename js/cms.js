// ==============================================
// PUSBISNAS FIREBASE HEADLESS CMS ENGINE
// ==============================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.18.0/firebase-app.js";
import { getFirestore, doc, getDoc, collection, getDocs, query, orderBy } from "https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js";
import { sortOngoing, sortArsip, isExclusive } from "./ongoing-order.js";

// Path aset dari CMS kadang relatif (assets/...); jadikan absolut supaya benar dari subfolder seperti /riwayat/
const asset = (u) => (u && !/^(?:[a-z][a-z0-9+.-]*:|\/|data:)/i.test(u)) ? '/' + u : (u || '');
// Poster multi-slide: daftar slide dari field CMS "image_urls" (satu URL per baris atau dipisah koma),
// atau dari data/poster-slides.json (dicocokkan dengan judul). Slide terakhir sebaiknya QR/link pendaftaran.
let slidesStatic = [];
const slidesPromise = fetch('/data/poster-slides.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : []).catch(() => []);
const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function slidesOf(d) {
    let list = Array.isArray(d.image_urls) ? d.image_urls : String(d.image_urls || '').split(/[\n,]+/);
    list = list.map(x => String(x).trim()).filter(Boolean);
    if (list.length < 2) {  // field CMS hanya dianggap daftar slide bila berisi 2 URL atau lebih
        const hay = ((d.title || '') + ' ' + (d.modal_target || '')).toLowerCase();
        const hit = slidesStatic.find(x => x.match && hay.includes(String(x.match).toLowerCase()));
        if (hit && Array.isArray(hit.slides)) { list = hit.slides.slice(); list.thumbs = !!hit.thumbs540; }
    }
    if (!list.length && d.image_url) list = [d.image_url];
    return list;
}
function posterMedia(d, eager, inModal) {
    const slides = slidesOf(d);
    const alt = 'Poster ' + esc(inModal ? d.modal_title : d.title);
    const load = eager ? 'fetchpriority="high"' : 'loading="lazy"';
    const wrapCb = inModal ? '' : ` onload="this.parentNode.classList.add('is-loaded')"`;
    const wrapErr = inModal ? '' : `;this.parentNode.classList.add('is-loaded')`;
    if (slides.length <= 1) {
        return `<img src="${asset(slides[0] || d.image_url)}" alt="${alt}" class="poster-img" decoding="async" ${load}${wrapCb} onerror="this.style.visibility='hidden'${wrapErr}">`;
    }
    const imgs = slides.map((u, i) => `<img src="${asset(u)}"${(slides.thumbs && !inModal) ? ` srcset="${asset(u.replace(/\.webp$/, '-540.webp'))} 540w, ${asset(u)} 1080w" sizes="(max-width: 768px) 92vw, 340px"` : ''} alt="${alt}, slide ${i + 1} dari ${slides.length}" class="poster-img ps-slide" decoding="async" ${inModal ? 'loading="lazy"' : (i === 0 ? load : 'fetchpriority="low"')}${i === 0 ? wrapCb : ''} onerror="this.style.visibility='hidden'${i === 0 ? wrapErr : ''}">`).join('');
    const dots = slides.map((_, i) => `<button type="button" class="ps-dot${i === 0 ? ' on' : ''}" data-i="${i}" aria-label="Slide ${i + 1}"></button>`).join('');
    return `<div class="ps" data-ps>
        <div class="ps-track" tabindex="0" aria-label="Slide poster, geser untuk melihat selanjutnya">${imgs}</div>
        <button type="button" class="ps-btn ps-prev" aria-label="Slide sebelumnya"><i class="fas fa-chevron-left" aria-hidden="true"></i></button>
        <button type="button" class="ps-btn ps-next" aria-label="Slide berikutnya"><i class="fas fa-chevron-right" aria-hidden="true"></i></button>
        <span class="ps-count" aria-hidden="true">1/${slides.length}</span>
        <div class="ps-dots">${dots}</div>
    </div>`;
}
const statusClass = (s) => /tutup|berakhir|selesai|closed/i.test(s || '') ? ' is-closed' : '';

// Cache lokal (stale-while-revalidate): kunjungan berikutnya langsung menampilkan data terakhir,
// lalu diperbarui senyap begitu data Firestore tiba.
const CACHE_PREFIX = "pusbisnas_cms_v1_";
function cacheGet(key) {
    try { const v = localStorage.getItem(CACHE_PREFIX + key); return v ? JSON.parse(v) : null; } catch (e) { return null; }
}
function cacheSet(key, value) {
    try { localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(value)); } catch (e) { /* kuota penuh / mode privat */ }
}
const fmtNum = (n) => (typeof n === "number" && isFinite(n)) ? n.toLocaleString("id-ID") : n;

const firebaseConfig = {
    apiKey: "AIzaSyARWa3rTSLxoaLBqYT09URuHuUyhH0SkJE",
    authDomain: "pusbisnas-cms.firebaseapp.com",
    projectId: "pusbisnas-cms",
    storageBucket: "pusbisnas-cms.firebasestorage.app",
    messagingSenderId: "265564239360",
    appId: "1:265564239360:web:dca3b3d266572bb0248ae5"
};

// Inisialisasi Firebase & Firestore
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// ----------------------------------------------
// FUNGSI 1: MENGAMBIL PENGATURAN GLOBAL WEBSITE
// ----------------------------------------------
async function loadGlobalSettings() {
    try {
        const docRef = doc(db, "web_content", "pengaturan_global");
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            const data = docSnap.data();
            
            // Helper: Mengubah isi teks (innerHTML)
            const setText = (id, text) => {
                const el = document.getElementById(id);
                if (el && text) el.innerHTML = text; 
            };
            
            // Helper: Mengubah atribut khusus & sinkronisasi langsung angka counter
            const setAttr = (id, attr, value) => {
                const el = document.getElementById(id);
                if (el && value) {
                    el.setAttribute(attr, value);
                    // Jika animasi counter sudah telanjur jalan sebelum Firebase merespon, langsung timpa angkanya
                    if (el.innerText !== "0") {
                        el.innerText = value;
                    }
                }
            };

            // 1. Eksekusi Render Teks
            setText("teks-hero-title", data.hero_title);
            setText("teks-hero-desc", data.hero_desc);
            setText("teks-tentang-kami", data.tentang_desc);
            setText("teks-impact-desc", data.impact_desc);
            setText("teks-stat1-label", data.stat1_label);
            setText("teks-stat2-label", data.stat2_label);
            setText("teks-stat3-label", data.stat3_label);
            setText("teks-layanan-desc", data.layanan_desc);
            setText("teks-wa", data.kontak_wa);
            setText("teks-email", data.kontak_email);
            setText("teks-ig", data.kontak_ig);
            
            // 2. Eksekusi Render Atribut Animasi Angka
            setAttr("teks-stat1-num", "data-target", data.stat1_num);
            setAttr("teks-stat2-num", "data-target", data.stat2_num);
            setAttr("teks-stat3-num", "data-target", data.stat3_num);

            console.log("CMS: Pengaturan Global Website berhasil dirender sepenuhnya!");
        }
    } catch (error) {
        console.error("Gagal menarik Pengaturan Global:", error);
    }
}

// ----------------------------------------------
// FUNGSI 2: MENGAMBIL DATA "ONGOING COMPETITIONS"
// ----------------------------------------------
async function loadOngoingCompetitions() {
    const gridKontainer = document.getElementById("kompetisi-dinamis");
    const modalKontainer = document.getElementById("modals-dinamis");

    if (gridKontainer && modalKontainer) {
        try {
            slidesStatic = await slidesPromise;
            const renderOngoing = (ongoingData) => {
            const gridParts = [];
            const modalParts = [];

            ongoingData.forEach((data, idx) => {
                // 1. RAKIT HTML KARTU LOMBA
                const cardHTML = `
                <div class="poster-card${data.kemitraan === 'official' ? ' is-official' : ''}${isExclusive(data) ? ' is-exclusive' : ''}" data-aos="fade-up" data-aos-duration="800">
                    ${isExclusive(data) ? '<div class="exclusive-ribbon" title="Kompetisi eksklusif"><i class="fas fa-star" aria-hidden="true"></i> Exclusive</div>' : ''}
                    ${data.kemitraan === 'official' ? '<div class="official-pin" title="Diselenggarakan atau dinaungi Pusbisnas"><i class="fas fa-thumbtack" aria-hidden="true"></i> Official Pusbisnas</div>' : ''}
                    <div class="poster-img-wrapper img-wait">
                        ${posterMedia(data, idx < 2, false)}
                    </div>
                    <div class="poster-content">
                        ${data.status ? `<span class="status-pill${statusClass(data.status)}">${data.status}</span>` : ''}
                        <span class="tag" style="font-size: 0.75rem; margin-bottom: 10px; display: inline-block;">${data.tag || ''}</span>
                        <h3 class="poster-title">${data.title || ''}</h3>
                        <div class="poster-meta">
                            <span><i class="fas fa-ticket-alt"></i> ${data.price || ''}</span>
                            <span><i class="fas fa-users"></i> ${data.team_type || ''}</span>
                        </div>
                        <button class="btn-detail-card" onclick="openModal('${data.modal_target}')">Lihat Detail <i class="fas fa-arrow-right"></i></button>
                        ${data.kemitraan === 'official' && /^\/[a-z0-9][a-z0-9\-\/]*$/i.test(data.halaman_url || '') ? `<a class="btn-official-page" href="${data.halaman_url}">Halaman Resmi Kompetisi <i class="fas fa-arrow-up-right-from-square" aria-hidden="true"></i></a>` : ''}
                    </div>
                </div>
                `;
                gridParts.push(cardHTML);

                // 2. RAKIT HTML POP-UP MODAL
                if (data.modal_title) {
                    // Pengecekan Aman: Hanya buat div logo jika URL-nya benar-benar ada di Firebase
                    let logosHTML = '';
                    if (data.modal_logo1 || data.modal_logo2) {
                        logosHTML = `<div class="modal-header-logos">`;
                        if (data.modal_logo1) logosHTML += `<img src="${asset(data.modal_logo1)}" alt="Logo 1" loading="lazy" decoding="async" onerror="this.remove()">`;
                        if (data.modal_logo2) logosHTML += `<img src="${asset(data.modal_logo2)}" alt="Logo 2" loading="lazy" decoding="async" onerror="this.remove()">`;
                        logosHTML += `</div>`;
                    }

                    const modalHTML = `
                    <div id="${data.modal_target}" class="detail-modal-overlay" onclick="closeModalOutside(event, '${data.modal_target}')">
                        <div class="detail-modal-container">
                            <div class="modal-header">
                                <div class="modal-header-brand">
                                    ${logosHTML}
                                    <h3>${data.modal_title}</h3>
                                </div>
                                <button class="close-modal" onclick="closeModal('${data.modal_target}')"><i class="fas fa-times"></i></button>
                            </div>
                            <div class="modal-body">
                                <div class="modal-split">
                                    <div class="modal-left">
                                        ${posterMedia(data, false, true)}
                                    </div>
                                    <div class="modal-right">
                                        <div class="modal-section">
                                            <h4><i class="fas fa-lightbulb"></i> Tema Utama</h4>
                                            <p class="highlight-quote">${data.modal_theme}</p>
                                        </div>
                                        <div class="modal-section">
                                            <h4><i class="fas fa-list-check"></i> Syarat & Ketentuan</h4>
                                            <ul>${data.modal_syarat}</ul>
                                        </div>
                                        <div class="modal-section">
                                            <h4><i class="fas fa-calendar-alt"></i> Timeline & Biaya</h4>
                                            <ul>${data.modal_timeline}</ul>
                                        </div>
                                        <div class="modal-section">
                                            <h4><i class="fas fa-trophy"></i> Kategori Juara & Benefit</h4>
                                            <ul>${data.modal_benefit}</ul>
                                        </div>
                                        <div class="modal-section">
                                            <h4><i class="fas fa-headset"></i> Narahubung Resmi</h4>
                                            <p>${data.modal_contact}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <!-- MODAL FOOTER DENGAN SPLIT ACTION BAR -->
                            <div class="modal-footer" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 15px;">
                                
                                <!-- Kiri: Tombol Instagram (Jika Ada) -->
                                <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                                    ${data.ig1_url ? `<a href="${data.ig1_url}" target="_blank" class="btn-modal-outline" style="border-color: #e1306c; color: #e1306c; display: flex; align-items: center; gap: 8px;"><i class="fab fa-instagram" style="font-size: 1.25rem;"></i> ${data.ig1_handle || 'Instagram 1'}</a>` : ''}
                                    ${data.ig2_url ? `<a href="${data.ig2_url}" target="_blank" class="btn-modal-outline" style="border-color: #e1306c; color: #e1306c; display: flex; align-items: center; gap: 8px;"><i class="fab fa-instagram" style="font-size: 1.25rem;"></i> ${data.ig2_handle || 'Instagram 2'}</a>` : ''}
                                </div>

                                <!-- Kanan: Tombol Guidebook & Daftar -->
                                <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                                    <a href="${data.modal_guidebook}" target="_blank" class="btn-modal-outline"><i class="fas fa-book"></i> Unduh Guidebook</a>
                                    <a href="${data.modal_daftar}" target="_blank" class="btn-modal-solid">Daftar Sekarang <i class="fas fa-rocket"></i></a>
                                </div>
                                
                            </div>
                        </div>
                    </div>
                    `;
                    modalParts.push(modalHTML);
                }
            });
            gridKontainer.innerHTML = gridParts.join("");
            modalKontainer.innerHTML = modalParts.join("");
            };

            // 1) tampilkan cache terakhir dulu (jika ada), 2) ambil data terbaru dan perbarui bila berbeda
            const cached = cacheGet("ongoing");
            if (cached) renderOngoing(cached);

            const querySnapshot = await getDocs(collection(db, "ongoing_competitions"));
            let ongoingData = [];
            querySnapshot.forEach(doc => ongoingData.push({ id: doc.id, ...doc.data() }));
            // SORTING LOGIC: urutan manual dari admin dulu, sisanya Buka -> Segera Hadir -> Ditutup -> Berakhir.
            // Aturan ada di js/ongoing-order.js (dipakai juga oleh preview di dashboard admin).
            ongoingData = sortOngoing(ongoingData);
            if (!cached || JSON.stringify(cached) !== JSON.stringify(ongoingData)) renderOngoing(ongoingData);
            cacheSet("ongoing", ongoingData);
            console.log("CMS: Data 'Ongoing Competitions' diurutkan berdasarkan Status!");
        } catch (error) {
            console.error("Gagal menarik data Ongoing:", error);
            if (!gridKontainer.querySelector(".poster-card")) gridKontainer.innerHTML = '<p class="cms-error">Data kompetisi belum bisa dimuat. Periksa koneksi, lalu muat ulang halaman.</p>';
        }
    }
}

// ----------------------------------------------
// FUNGSI 3: MENGAMBIL DATA "ARSIP EVENT"
// ----------------------------------------------
async function loadArchivedProjects() {
    const arsipKontainer = document.getElementById("arsip-dinamis");

    if (arsipKontainer) {
        try {
            // BUG FIX: Kita cabut fungsi orderBy dari server untuk menghindari Bug Mixed Data Types.
            // Kita tarik mentah, lalu kita konversi dan urutkan di dalam memori browser!
            const renderArsip = (arsipData) => {
            const arsipParts = [];
            // Dua laci: Diselenggarakan Pusbisnas dulu, lalu Media Partner (urutan di dalam laci tetap mengikuti urutan admin)
            const isOff = (d) => d.kemitraan === 'official';
            const offList = arsipData.filter(isOff);
            const medList = arsipData.filter((d) => !isOff(d));
            const heading = (icon, title, note) => `<div class="arsip-group-head"><h3><i class="${icon}" aria-hidden="true"></i> ${title}</h3><p>${note}</p></div>`;
            const ordered = [];
            if (offList.length) ordered.push({ head: heading('fas fa-thumbtack', 'Diselenggarakan, Dinaungi, &amp; Kerja Sama Resmi', 'Event yang diselenggarakan, dinaungi, atau dijalankan lewat kerja sama resmi dengan Pusbisnas.') });
            offList.forEach((d) => ordered.push({ d }));
            if (medList.length) ordered.push({ head: heading('fas fa-bullhorn', 'Media Partner', 'Event pihak lain yang kami bantu publikasikan.') });
            medList.forEach((d) => ordered.push({ d }));
            ordered.forEach((it) => {
                if (it.head) { arsipParts.push(it.head); return; }
                const data = it.d;
                const hasStats = data.stat1_num || data.stat2_num;
                
                const gridStyle = hasStats ? "" : `style="grid-template-columns: 1fr; text-align: center;"`;
                const centerStyle = hasStats ? "" : `style="justify-content: center;"`;
                const brandMargin = hasStats ? "" : `style="max-width: 800px; margin: 0 auto;"`;

                const arsipHTML = `
                <div class="premium-card project-card completed-card mb-5" data-aos="fade-up" data-aos-duration="1200">
                    <div class="card-header-actions">
                        <div class="status-badge-elite completed" data-aos="zoom-in" data-aos-delay="300">
                            <i class="fas fa-check-circle"></i> ${data.date || ''}
                        </div>
                    </div>

                    <div class="project-grid" ${gridStyle}>
                        <div class="project-brand" data-aos="fade-right" data-aos-delay="200" ${brandMargin}>
                            <div class="logo-box-light project-logos" ${centerStyle}>
                                ${data.logo1_url ? `<img src="${asset(data.logo1_url)}" alt="Logo ${data.title || 'event'}" class="project-logo" loading="lazy" decoding="async" onerror="this.remove()">` : ''}
                                ${data.logo2_url ? `<img src="${asset(data.logo2_url)}" alt="Logo ${data.title || 'event'}" class="project-logo" loading="lazy" decoding="async" onerror="this.remove()">` : ''}
                            </div>
                            
                            <h3 class="title-serif text-muted-gold">${data.title || ''}</h3>
                            ${data.quote ? `<p class="theme-quote">${data.quote}</p>` : ''}
                            <p class="project-desc">${data.desc || ''}</p>
                            
                            <div class="cta-group" ${centerStyle}>
                                ${data.ig1_url ? `<a href="${data.ig1_url}" target="_blank" class="social-text-link"><i class="fab fa-instagram"></i> ${data.ig1_handle}</a>` : ''}
                                ${data.ig2_url ? `<a href="${data.ig2_url}" target="_blank" class="social-text-link"><i class="fab fa-instagram"></i> ${data.ig2_handle}</a>` : ''}
                                ${data.web_url ? `<a href="${data.web_url}" target="_blank" class="social-text-link"><i class="fas fa-globe"></i> ${data.web_handle}</a>` : ''}
                            </div>
                        </div>
                        
                        ${hasStats ? `
                        <div class="project-stats-container counter-trigger-area" data-aos="fade-left" data-aos-delay="400">
                            ${data.stat1_num ? `<div class="stat-box completed-stat"><div class="stat-icon"><i class="${data.stat1_icon || 'fas fa-users-cog'}"></i></div><div class="stat-data"><span class="firebase-counter" data-target="${data.stat1_num}">0</span><span class="plus">+</span></div><div class="stat-label">${data.stat1_label}</div></div>` : ''}
                            ${data.stat2_num ? `<div class="stat-box completed-stat"><div class="stat-icon"><i class="${data.stat2_icon || 'fas fa-user-tie'}"></i></div><div class="stat-data"><span class="firebase-counter" data-target="${data.stat2_num}">0</span><span class="plus">+</span></div><div class="stat-label">${data.stat2_label}</div></div>` : ''}
                            ${data.stat3_num ? `<div class="stat-box completed-stat"><div class="stat-icon"><i class="${data.stat3_icon || 'fas fa-university'}"></i></div><div class="stat-data"><span class="firebase-counter" data-target="${data.stat3_num}">0</span><span class="plus">+</span></div><div class="stat-label">${data.stat3_label}</div></div>` : ''}
                            ${data.stat4_num ? `<div class="stat-box completed-stat"><div class="stat-icon"><i class="${data.stat4_icon || 'fas fa-bullhorn'}"></i></div><div class="stat-data"><span class="firebase-counter" data-target="${data.stat4_num}">0</span><span class="plus">+</span></div><div class="stat-label">${data.stat4_label}</div></div>` : ''}
                        </div>
                        ` : ''}
                    </div>
                </div>
                `;
                arsipParts.push(arsipHTML);
            });
            arsipKontainer.innerHTML = arsipParts.join("");

            // SULAP 2: Mesin Animasi Angka Berbasis Scroll (Intersection Observer)
            const triggerAreas = arsipKontainer.querySelectorAll('.counter-trigger-area');
            
            const firebaseObserver = new IntersectionObserver((entries, observer) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        const countersInArea = entry.target.querySelectorAll('.firebase-counter');
                        
                        countersInArea.forEach(counter => {
                            const target = +counter.getAttribute('data-target');
                            const duration = 2000; 
                            const increment = target / (duration / 16); 
                            
                            let currentCount = 0;
                            const updateCounter = () => {
                                currentCount += increment;
                                if (currentCount < target) {
                                    counter.innerText = fmtNum(Math.ceil(currentCount));
                                    setTimeout(updateCounter, 16);
                                } else {
                                    counter.innerText = fmtNum(target);
                                }
                            };
                            updateCounter();
                        });
                        observer.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.2 }); 

            triggerAreas.forEach(area => {
                firebaseObserver.observe(area);
            });

            };

            const cachedArsip = cacheGet("arsip");
            if (cachedArsip) renderArsip(cachedArsip);

            const querySnapshot = await getDocs(collection(db, "completed_projects"));
            let arsipData = [];
            querySnapshot.forEach(doc => arsipData.push({ id: doc.id, ...doc.data() }));
            // SORTING LOGIC: order terkecil di atas (aturan di js/ongoing-order.js, dikelola lewat panel Atur Urutan di admin).
            arsipData = sortArsip(arsipData);
            if (!cachedArsip || JSON.stringify(cachedArsip) !== JSON.stringify(arsipData)) renderArsip(arsipData);
            cacheSet("arsip", arsipData);

            console.log("CMS: Bug Urutan Arsip Berhasil Diperbaiki (Client-Side Sorting)!");
        } catch (error) {
            console.error("Gagal menarik data Arsip Event:", error);
            if (!arsipKontainer.querySelector(".completed-card")) arsipKontainer.innerHTML = '<p class="cms-error">Arsip belum bisa dimuat. Periksa koneksi, lalu muat ulang halaman.</p>';
        }
    }
}

// ----------------------------------------------
// JALANKAN SEMUA FUNGSI SAAT FILE DIMUAT
// ----------------------------------------------
loadGlobalSettings();
loadOngoingCompetitions();
loadArchivedProjects();