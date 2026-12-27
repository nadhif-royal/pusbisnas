document.addEventListener('DOMContentLoaded', () => {

    /* --- 1. Inisialisasi AOS (Animate On Scroll) --- */
    // jeda bertahap untuk kartu yang sudah ber-AOS di dalam grid (hanya mengisi yang belum punya delay)
    document.querySelectorAll('.vc-grid, .explore-grid, .sdg-grid, #kompetisi-dinamis').forEach(function (g) {
        Array.prototype.forEach.call(g.children, function (el, i) {
            if (el.hasAttribute('data-aos') && !el.hasAttribute('data-aos-delay')) el.setAttribute('data-aos-delay', String((i % 4) * 90));
        });
    });

    AOS.init({
        once: true,       // Animasi berjalan 1 kali
        offset: 80,       // Mulai animasi 80px sebelum masuk viewport
        duration: 800,    // Durasi animasi 800ms
        easing: 'ease-out-cubic', // Efek transisi halus
    });

    /* --- 2. Mobile Menu --- */
    const mobileMenu = document.getElementById('mobile-menu');
    const navMenu = document.querySelector('.nav-menu');

    if(mobileMenu) {
        mobileMenu.addEventListener('click', () => {
            navMenu.classList.toggle('active');
            mobileMenu.classList.toggle('active');
        });
    }

    // Close menu when clicking a link
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', () => {
            navMenu.classList.remove('active');
            mobileMenu.classList.remove('active');
        });
    });

    /* --- 3. Number Counter Animation (Intersection Observer) --- */
    const speed = 200; // Semakin kecil semakin cepat

    // Observer HANYA memicu animasi di area yang SEDANG dilihat
    const counterObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                // Cari angka HANYA di dalam kotak yang sedang disorot layar
                const countersInArea = entry.target.querySelectorAll('.counter');
                
                countersInArea.forEach(counter => {
                    const target = +counter.getAttribute('data-target');
                    const inc = target / speed;
                    let count = 0;
                    const fmt = (n) => n.toLocaleString('id-ID');
                    const updateCount = () => {
                        if (count < target) {
                            count = Math.min(target, Math.ceil(count + inc));
                            counter.innerText = fmt(count);
                            setTimeout(updateCount, 15);
                        } else {
                            counter.innerText = fmt(target);
                        }
                    };
                    updateCount();
                });
                
                // Stop observing area ini agar tidak menghitung ulang
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.2 }); // Memulai saat 20% area terlihat agar tidak keburu terlewat

    const triggerAreas = document.querySelectorAll('.counter-trigger-area');
    triggerAreas.forEach(area => {
        // Set awal angka menjadi 0 sebelum di-scroll
        area.querySelectorAll('.counter').forEach(c => c.innerText = '0');
        counterObserver.observe(area);
    });

    /* --- 4. Dynamic Marquee Generation (334 Institutions) --- */
    // Daftar urut A-Z. Dibagi selang-seling ke dua baris supaya tiap baris tetap A-Z dan jenis institusi bercampur.
    const institutions = [
        "Binus University",
        "Cahaya Rancamaya Islamic Boarding School",
        "Cakrawala University",
        "Calvin Institute of Technology",
        "Fitrah Islamic World Academy",
        "Government College University Faisalabad (Pakistan)",
        "IAI SEBI",
        "IAIN Fattahul Muluk Papua",
        "Institut Ilmu Sosial dan Bisnis Andi Sapada",
        "Institut Ilmu Sosial dan Manajemen STIAMI",
        "Institut Informatika dan Bisnis Darmajaya",
        "Institut Pemerintahan Dalam Negeri (IPDN)",
        "Institut Teknologi Adhi Tama Surabaya",
        "Institut Teknologi Bandung (ITB)",
        "Institut Teknologi dan Bisnis Ahmad Dahlan Lamongan",
        "Institut Teknologi dan Bisnis Haji Agus Salim",
        "Institut Teknologi dan Bisnis Tuban",
        "Institut Teknologi Del",
        "Institut Teknologi Kalimantan (ITK)",
        "Institut Teknologi PLN (ITPLN)",
        "Institut Teknologi Sains Bandung (ITSB)",
        "Institut Teknologi Sains dan Kesehatan RS dr. Soepraoen Malang",
        "Institut Teknologi Sawit Indonesia",
        "Institut Teknologi Sepuluh Nopember (ITS)",
        "Institut Teknologi Sumatera (ITERA)",
        "International Prof. Dr. Muhammed Hamidullah Imam Hatip High School (Turki)",
        "IPB University",
        "Kolese Kanisius",
        "MA Ummul Akhyar",
        "MA Unggulan Amanatul Ummah",
        "MAN 1 Kota Kediri",
        "MAN 1 Kudus",
        "MAN 1 Tuban",
        "MAN 2 Kota Bengkulu",
        "MAN 2 Kota Malang",
        "MAN 2 Kudus",
        "MAN 2 Pasuruan",
        "MAN 4 Sleman",
        "MAN Insan Cendekia Kota Batam",
        "MAS Ummul Quro Al Islami",
        "Perbanas Institute",
        "PKN STAN",
        "Politeknik APP Jakarta",
        "Politeknik Artificial Intelligence Budi Mulia Dua",
        "Politeknik Astra",
        "Politeknik Elektronika Negeri Surabaya (PENS)",
        "Politeknik Energi dan Migas Akamigas",
        "Politeknik Kesehatan TNI AU Adisutjipto",
        "Politeknik Keuangan Negara STAN",
        "Politeknik Manufaktur",
        "Politeknik Negeri Bandung",
        "Politeknik Negeri Bengkalis",
        "Politeknik Negeri Jakarta (PNJ)",
        "Politeknik Negeri Jember (Polije)",
        "Politeknik Negeri Lampung",
        "Politeknik Negeri Lhokseumawe",
        "Politeknik Negeri Malang",
        "Politeknik Negeri Padang",
        "Politeknik Negeri Samarinda",
        "Politeknik Negeri Semarang (Polines)",
        "Politeknik Negeri Subang",
        "Politeknik Pembangunan Pertanian Yogyakarta-Magelang",
        "Politeknik Perkapalan Negeri Surabaya",
        "Politeknik Statistika STIS",
        "Poltekkes Kemenkes Jakarta 2",
        "Poltekkes Kemenkes Padang",
        "President University",
        "Puhua School Purwokerto",
        "Sampoerna University",
        "Sekolah Bunda Mulia",
        "Sekolah Terpadu Pahoa",
        "Sekolah Tinggi Ilmu Ekonomi YKPN",
        "Sekolah Tinggi Perpajakan Indonesia",
        "Sekolah Tinggi Teknologi Pomosda",
        "Shanghai University (Tiongkok)",
        "SMA Al Falah Darmo Surabaya",
        "SMA Al Hikmah Surabaya",
        "SMA Avicenna Jagakarsa",
        "SMA Bina Insan Mandiri",
        "SMA Brawijaya Smart School",
        "SMA Citra Berkat Tangerang",
        "SMA Harapan Mandiri",
        "SMA Islam Dian Didaktika Cinere",
        "SMA Katolik Frateran Surabaya",
        "SMA Lab UM Malang",
        "SMA Labschool Bintaro",
        "SMA Labschool Cibubur",
        "SMA Labschool Jakarta",
        "SMA LHI",
        "SMA Muhammadiyah 1 Taman",
        "SMA Muhammadiyah Program Khusus Kottabarat Surakarta",
        "SMA Mutiara Bangsa 7",
        "SMA Notre Dame Puri",
        "SMA Palembang Harapan",
        "SMA Pelita Cemerlang",
        "SMA Pradita Dirgantara",
        "SMA Progresif Bumi Shalawat",
        "SMA PU Albayan Cendekia Cianjur",
        "SMA Regina Pacis Surakarta",
        "SMA Santa Laurensia",
        "SMA Santa Laurensia Suvarna Sutera",
        "SMA Santa Theresia",
        "SMA Tarakanita 2",
        "SMA Thursina IIBS Malang",
        "SMA Unggul Del",
        "SMA Unggulan CT Arsa Foundation Sukoharjo",
        "SMA Unggulan Karangsawo",
        "SMA Unggulan RUSHD",
        "SMA Xin Zhong Surabaya",
        "SMAIT Nurul Islam Tengaran",
        "SMAIT Ummul Quro Bogor",
        "SMAK 1 BPK Penabur Bandung",
        "SMAK 1 Penabur Jakarta",
        "SMAK 2 Penabur Jakarta",
        "SMAK 5 Penabur",
        "SMAK Gloria 2",
        "SMAK Kasih Kemuliaan",
        "SMAK Kolese Santo Yusup Malang",
        "SMAN 1 Ciamis",
        "SMAN 1 Garum",
        "SMAN 1 Jombang",
        "SMAN 1 Kedamean",
        "SMAN 1 Klaten",
        "SMAN 1 Mataram",
        "SMAN 1 Wonosari",
        "SMAN 11 Kabupaten Tangerang",
        "SMAN 11 Surabaya",
        "SMAN 13 Semarang",
        "SMAN 13 Tangerang",
        "SMAN 14 Jakarta",
        "SMAN 16 Surabaya",
        "SMAN 2 Kuta",
        "SMAN 20 Bandung",
        "SMAN 24 Bandung",
        "SMAN 3 Malang",
        "SMAN 3 Nunukan",
        "SMAN 3 Sidoarjo",
        "SMAN 3 Surakarta",
        "SMAN 4 Semarang",
        "SMAN 5 Denpasar",
        "SMAN 5 Palangkaraya",
        "SMAN 5 Surabaya",
        "SMAN 5 Yogyakarta",
        "SMAN 59 Jakarta",
        "SMAN 67 Jakarta",
        "SMAN 7 Denpasar",
        "SMAN 7 Semarang",
        "SMAN 8 Denpasar",
        "SMAN 8 Malang",
        "SMAN 8 Yogyakarta",
        "SMAN 81 Jakarta",
        "SMAN Kalisat",
        "SMAS IT Nur Hidayah",
        "SMAS Mutiara Bunda",
        "SMK Bina Informatika",
        "SMK Cyber Media Jakarta",
        "SMK Maitreyawira Batam",
        "SMK Muhammadiyah 1 Gresik",
        "SMK Pariwisata Metland School Cileungsi",
        "SMK SMTI Makassar",
        "SMK Telkom Malang",
        "SMKN 1 Bandung",
        "SMKN 1 Cibinong",
        "SMKN 1 Jakarta",
        "SMKN 1 Mojosongo",
        "SMKN 1 Panjatan",
        "SMKN 1 Plered Purwakarta",
        "SMKN 1 Pungging",
        "SMKN 1 Surabaya",
        "SMKN 2 Kabupaten Tangerang",
        "SMKN 4 Bandung",
        "SMKN 48 Jakarta",
        "SMKN 6 Malang",
        "STIE Ciputra Makassar",
        "STIE Malangkucecwara",
        "STMIK IKMI Cirebon",
        "Tarumanagara Xinya College",
        "Telkom University",
        "Telkom University Surabaya",
        "Tianjin University (Tiongkok)",
        "Trisakti School of Management",
        "UAJY",
        "UIN Alauddin Makassar",
        "UIN Antasari Banjarmasin",
        "UIN KHAS Jember",
        "UIN Kiai Haji Achmad Siddiq Jember",
        "UIN Maulana Malik Ibrahim Malang",
        "UIN Raden Mas Said Surakarta",
        "UIN Siber Syekh Nurjati",
        "UIN Sunan Ampel Surabaya",
        "UIN Sunan Gunung Djati Bandung",
        "UIN Sunan Kalijaga Yogyakarta",
        "UIN Sunan Kudus",
        "UIN Syarif Hidayatullah",
        "UIN Syarif Hidayatullah Jakarta",
        "Universitas Ahmad Dahlan (UAD)",
        "Universitas Airlangga",
        "Universitas 'Aisyiyah Yogyakarta",
        "Universitas AMIKOM Yogyakarta",
        "Universitas Andalas",
        "Universitas Ary Ginanjar",
        "Universitas Atma Jaya Yogyakarta",
        "Universitas Baiturrahmah",
        "Universitas Bakrie",
        "Universitas Bangka Belitung",
        "Universitas Battuta Sumatera Utara",
        "Universitas Bengkulu",
        "Universitas Binawan",
        "Universitas Bojonegoro",
        "Universitas BPD",
        "Universitas Brawijaya",
        "Universitas Bunda Mulia",
        "Universitas Ciputra Jakarta",
        "Universitas Ciputra Makassar",
        "Universitas Ciputra Surabaya",
        "Universitas Darul Ulum Islamic Centre Sudirman",
        "Universitas Darussalam Gontor",
        "Universitas Dharmawangsa",
        "Universitas Dian Nusantara",
        "Universitas Dian Nuswantoro",
        "Universitas Dinamika",
        "Universitas Diponegoro",
        "Universitas Esa Unggul",
        "Universitas Gadjah Mada",
        "Universitas Gunadarma",
        "Universitas Harkat Negeri",
        "Universitas Hasanuddin",
        "Universitas Hasyim Asy'ari Tebuireng Jombang",
        "Universitas Ibrahimy",
        "Universitas Indonesia",
        "Universitas Indonesia Membangun",
        "Universitas Indraprasta PGRI",
        "Universitas Insan Cita Indonesia",
        "Universitas Internasional Semen Indonesia",
        "Universitas Islam Bandung",
        "Universitas Islam Ibrahimy Banyuwangi",
        "Universitas Islam Indonesia (UII)",
        "Universitas Islam Jakarta",
        "Universitas Islam Malang",
        "Universitas Islam Negeri Raden Intan Lampung",
        "Universitas Islam Negeri Sunan Gunung Djati Bandung",
        "Universitas Islam Sultan Agung",
        "Universitas Islam Syekh-Yusuf Tangerang",
        "Universitas Jambi",
        "Universitas Jember",
        "Universitas Jenderal Soedirman (Unsoed)",
        "Universitas Katolik Musi Charitas",
        "Universitas Katolik Parahyangan",
        "Universitas Katolik Soegijapranata",
        "Universitas Klabat",
        "Universitas Kristen Duta Wacana",
        "Universitas Kristen Krida Wacana (UKRIDA)",
        "Universitas Kristen Maranatha",
        "Universitas Kristen Petra",
        "Universitas Lambung Mangkurat",
        "Universitas Lampung",
        "Universitas Malikussaleh",
        "Universitas Maritim Raja Ali Haji",
        "Universitas Mataram",
        "Universitas Mercu Buana",
        "Universitas Merdeka Malang",
        "Universitas Muhammadiyah A.R. Fachruddin",
        "Universitas Muhammadiyah Aceh",
        "Universitas Muhammadiyah Cirebon",
        "Universitas Muhammadiyah Kudus",
        "Universitas Muhammadiyah Makassar",
        "Universitas Muhammadiyah Malang",
        "Universitas Muhammadiyah Mataram",
        "Universitas Muhammadiyah Pringsewu",
        "Universitas Muhammadiyah Purwokerto",
        "Universitas Muhammadiyah Riau",
        "Universitas Muhammadiyah Sidoarjo",
        "Universitas Muhammadiyah Surakarta",
        "Universitas Muhammadiyah Yogyakarta",
        "Universitas Mulawarman",
        "Universitas Multi Data Palembang",
        "Universitas Multimedia Nusantara",
        "Universitas Muria Kudus",
        "Universitas Muslim Indonesia",
        "Universitas Nahdlatul Ulama Surabaya (UNUSA)",
        "Universitas Negeri Jakarta",
        "Universitas Negeri Makassar",
        "Universitas Negeri Malang",
        "Universitas Negeri Medan",
        "Universitas Negeri Padang",
        "Universitas Negeri Semarang",
        "Universitas Negeri Surabaya",
        "Universitas Negeri Yogyakarta",
        "Universitas Nusa Mandiri",
        "Universitas Padjadjaran",
        "Universitas Pakuan",
        "Universitas Pamulang",
        "Universitas Pancasakti Tegal",
        "Universitas Pancasila",
        "Universitas Pelita Bangsa",
        "Universitas Pendidikan Ganesha",
        "Universitas Pendidikan Indonesia (UPI)",
        "Universitas Pertamina",
        "Universitas PGRI Semarang",
        "Universitas Prasetiya Mulya",
        "Universitas Putra Bangsa",
        "Universitas Riau",
        "Universitas Sangga Buana YPKP",
        "Universitas Santo Borromeus",
        "Universitas Sebelas Maret (UNS)",
        "Universitas Siliwangi",
        "Universitas Singaperbangsa Karawang (Unsika)",
        "Universitas Sriwijaya",
        "Universitas Sugeng Hartono",
        "Universitas Sultan Ageng Tirtayasa",
        "Universitas Sumatera Utara (USU)",
        "Universitas Surabaya (Ubaya)",
        "Universitas Syiah Kuala",
        "Universitas Tadulako",
        "Universitas Tanjungpura",
        "Universitas Tarumanagara",
        "Universitas Tazkia",
        "Universitas Teknokrat Indonesia",
        "Universitas Teknologi Bandung",
        "Universitas Terbuka",
        "Universitas Teuku Umar",
        "Universitas Tidar",
        "Universitas Trilogi",
        "Universitas Trisakti",
        "Universitas Trunojoyo Madura",
        "Universitas Udayana",
        "Universitas Wahid Hasyim",
        "Universitas Widya Mandala",
        "Universitas Widyatama",
        "Universitas Winaya Mukti",
        "University of Birmingham",
        "UPN Veteran Jakarta",
        "UPN Veteran Jawa Timur",
        "UPN Veteran Yogyakarta"
    ];

    const track1Data = institutions.filter((_, i) => i % 2 === 0);
    const track2Data = institutions.filter((_, i) => i % 2 === 1);

    function populateMarquee(trackId, data) {
        const track = document.getElementById(trackId);
        if(!track) return;
        
        // 2 salinan sudah cukup: animasi bergeser -50% (satu salinan) lalu mengulang tanpa patah
        let htmlContent = '';
        for(let i=0; i < 2; i++) {
            data.forEach(inst => {
                htmlContent += `<div class="inst-item">${inst}</div>`;
            });
        }
        track.innerHTML = htmlContent;
    }

    populateMarquee('marquee-track-1', track1Data);
    populateMarquee('marquee-track-2', track2Data);

    /* --- 5. Navbar Scroll Effect --- */
    window.addEventListener('scroll', () => {
        const nav = document.querySelector('.premium-glass');
        if (!nav) return;
        // Gunakan CSS class untuk mengubah warna, agar sinkron dengan Light/Dark Mode
        if (window.scrollY > 50) {
            nav.classList.add('scrolled');
            // Hapus sisa inline-style jika sebelumnya menyangkut
            nav.style.background = '';
            nav.style.boxShadow = '';
            nav.style.borderBottom = '';
        } else {
            nav.classList.remove('scrolled');
        }
    });

    /* --- 6. Theme Toggle Logic (Light/Dark Mode) --- */
    const themeToggleBtn = document.getElementById('theme-toggle');
    if (themeToggleBtn) {
        const themeIcon = themeToggleBtn.querySelector('i');
        const body = document.body;

        // Cek preferensi user yang tersimpan sebelumnya di localStorage
        if (localStorage.getItem('theme') === 'light') {
            body.classList.add('light-mode');
            if (themeIcon) themeIcon.classList.replace('fa-sun', 'fa-moon');
        }

        // Fungsi saat tombol ditekan
        themeToggleBtn.addEventListener('click', () => {
            body.classList.toggle('light-mode');
            
            if (body.classList.contains('light-mode')) {
                if (themeIcon) {
                    themeIcon.classList.replace('fa-sun', 'fa-moon');
                    themeIcon.style.transition = "transform 0.4s ease";
                    themeIcon.style.transform = "rotate(360deg)";
                }
                localStorage.setItem('theme', 'light');
            } else {
                if (themeIcon) {
                    themeIcon.classList.replace('fa-moon', 'fa-sun');
                    themeIcon.style.transition = "transform 0.4s ease";
                    themeIcon.style.transform = "rotate(0deg)";
                }
                localStorage.setItem('theme', 'dark');
            }
        });
    }
});

// Reveal ringan untuk bagian yang tidak memakai AOS (Value Creation, Jelajahi): aman bila JS/Observer gagal
(function () {
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var groups = ['.vc-head', '.vc-grid', '.explore-grid'];
    var targets = [];
    document.querySelectorAll(groups.join(',')).forEach(function (g) {
        var kids = g.matches('.vc-head') ? g.children : g.children;
        Array.prototype.forEach.call(kids, function (el, i) { el.style.setProperty('--rv-d', (i % 4) * 90 + 'ms'); targets.push(el); });
    });
    if (!targets.length) return;
    var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('rv-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    targets.forEach(function (el) { el.classList.add('rv'); io.observe(el); });
    // pengaman: jika karena sebab apa pun belum tampil dalam 4 detik, tampilkan semua
    setTimeout(function () { targets.forEach(function (el) { el.classList.add('rv-in'); }); }, 4000);
})();

/* Jeda marquee institusi saat di luar layar */
(function () {
    var sec = document.querySelector('.institutions-section');
    if (!sec || !('IntersectionObserver' in window)) { if (sec) sec.classList.add('in-view'); return; }
    new IntersectionObserver(function (es) {
        es.forEach(function (e) { sec.classList.toggle('in-view', e.isIntersecting); });
    }, { rootMargin: '120px 0px' }).observe(sec);
})();
