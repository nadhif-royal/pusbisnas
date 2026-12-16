document.addEventListener('DOMContentLoaded', () => {

    /* --- 1. Inisialisasi AOS (Animate On Scroll) --- */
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
                    const updateCount = () => {
                        const target = +counter.getAttribute('data-target');
                        const count = +counter.innerText;
                        const inc = target / speed;

                        if (count < target) {
                            counter.innerText = Math.ceil(count + inc);
                            setTimeout(updateCount, 15);
                        } else {
                            counter.innerText = target;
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

    /* --- 4. Dynamic Marquee Generation (140 Institutions) --- */
    // Daftar urut A-Z. Dibagi selang-seling ke dua baris supaya tiap baris tetap A-Z dan jenis institusi bercampur.
    const institutions = [
        "Binus University",
        "Cahaya Rancamaya Islamic Boarding School",
        "Cakrawala University",
        "Institut Pemerintahan Dalam Negeri (IPDN)",
        "Institut Teknologi Adi Tama Surabaya",
        "Institut Teknologi Bandung (ITB)",
        "Institut Teknologi dan Bisnis Haji Agus Salim",
        "Institut Teknologi Del",
        "Institut Teknologi Kalimantan (ITK)",
        "Institut Teknologi Sains Bandung (ITSB)",
        "Institut Teknologi Sawit Indonesia",
        "Institut Teknologi Sepuluh Nopember (ITS)",
        "Institut Teknologi Sumatera (ITERA)",
        "IPB University",
        "MA Ummul Akhyar",
        "MAN 2 Kota Malang",
        "MAN 2 Kudus",
        "MAN Insan Cendekia Kota Batam",
        "PKN STAN",
        "Politeknik Astra",
        "Politeknik Elektronika Negeri Surabaya (PENS)",
        "Politeknik Negeri Bandung",
        "Politeknik Negeri Jakarta (PNJ)",
        "Politeknik Negeri Jember (Polije)",
        "Politeknik Negeri Malang",
        "Politeknik Negeri Semarang (Polines)",
        "Politeknik Statistika STIS",
        "President University",
        "SMA Al Falah Darmo Surabaya",
        "SMA Al Hikmah Surabaya",
        "SMA Bina Insan Mandiri",
        "SMA Brawijaya Smart School",
        "SMA Lab UM Malang",
        "SMA Labschool Bintaro",
        "SMA Labschool Cibubur",
        "SMA Pradita Dirgantara",
        "SMA Santa Laurensia Suvarna Sutera",
        "SMA Thursina IIBS Malang",
        "SMA Unggulan CT Arsa Foundation Sukoharjo",
        "SMA Unggulan RUSHD",
        "SMAK 1 BPK Penabur Bandung",
        "SMAK 5 Penabur",
        "SMAK Gloria 2",
        "SMAK Kolese Santo Yusup Malang",
        "SMAN 1 Wonosari",
        "SMAN 13 Tangerang",
        "SMAN 14 Jakarta",
        "SMAN 16 Surabaya",
        "SMAN 20 Bandung",
        "SMAN 24 Bandung",
        "SMAN 5 Denpasar",
        "SMAN 59 Jakarta",
        "SMAN 8 Malang",
        "SMK Telkom Malang",
        "SMKN 1 Bandung",
        "SMKN 1 Jakarta",
        "SMKN 1 Mojosongo",
        "SMKN 48 Jakarta",
        "STIE Ciputra Makassar",
        "STMIK IKMI Cirebon",
        "Telkom University",
        "Telkom University Surabaya",
        "Trisakti School of Management",
        "UAJY",
        "UIN Alauddin Makassar",
        "UIN KHAS Jember",
        "UIN Siber Syekh Nurjati",
        "UIN Sunan Ampel Surabaya",
        "UIN Sunan Gunung Djati Bandung",
        "UIN Sunan Kalijaga Yogyakarta",
        "UIN Syarif Hidayatullah",
        "Universitas Ahmad Dahlan (UAD)",
        "Universitas Airlangga",
        "Universitas AMIKOM Yogyakarta",
        "Universitas Andalas",
        "Universitas Ary Ginanjar",
        "Universitas Baiturrahmah",
        "Universitas Bakrie",
        "Universitas Bangka Belitung",
        "Universitas Brawijaya",
        "Universitas Bunda Mulia",
        "Universitas Ciputra Makassar",
        "Universitas Ciputra Surabaya",
        "Universitas Diponegoro",
        "Universitas Esa Unggul",
        "Universitas Gadjah Mada",
        "Universitas Hasanuddin",
        "Universitas Indonesia",
        "Universitas Indonesia Membangun",
        "Universitas Indraprasta PGRI",
        "Universitas Islam Indonesia (UII)",
        "Universitas Islam Malang",
        "Universitas Jambi",
        "Universitas Jember",
        "Universitas Jenderal Soedirman (Unsoed)",
        "Universitas Kristen Krida Wacana (UKRIDA)",
        "Universitas Lambung Mangkurat",
        "Universitas Lampung",
        "Universitas Mataram",
        "Universitas Mercu Buana",
        "Universitas Merdeka Malang",
        "Universitas Muhammadiyah Malang",
        "Universitas Muhammadiyah Surakarta",
        "Universitas Muhammadiyah Yogyakarta",
        "Universitas Mulawarman",
        "Universitas Multi Data Palembang",
        "Universitas Multimedia Nusantara",
        "Universitas Muslim Indonesia",
        "Universitas Nahdlatul Ulama Surabaya (UNUSA)",
        "Universitas Negeri Jakarta",
        "Universitas Negeri Makassar",
        "Universitas Negeri Malang",
        "Universitas Negeri Medan",
        "Universitas Negeri Semarang",
        "Universitas Negeri Surabaya",
        "Universitas Negeri Yogyakarta",
        "Universitas Padjadjaran",
        "Universitas Pendidikan Ganesha",
        "Universitas Pendidikan Indonesia (UPI)",
        "Universitas Prasetiya Mulya",
        "Universitas Riau",
        "Universitas Santo Borromeus",
        "Universitas Sebelas Maret (UNS)",
        "Universitas Singaperbangsa Karawang (Unsika)",
        "Universitas Sriwijaya",
        "Universitas Sultan Ageng Tirtayasa",
        "Universitas Sumatera Utara (USU)",
        "Universitas Surabaya (Ubaya)",
        "Universitas Syiah Kuala",
        "Universitas Tarumanagara",
        "Universitas Teknokrat Indonesia",
        "Universitas Tidar",
        "Universitas Trunojoyo Madura",
        "Universitas Udayana",
        "Universitas Widya Mandala",
        "Universitas Widyatama",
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