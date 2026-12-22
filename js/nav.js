// Navbar bersama: dropdown aksesibel, menu mobile, tema terang/gelap, penanda halaman aktif.
// Satu-satunya pemilik tombol tema (#snav-theme) dan hamburger (#snav-toggle) di semua halaman.
(function () {
    'use strict';
    var root = document.documentElement;
    var KEY = 'theme';

    function readTheme() { try { return localStorage.getItem(KEY) === 'light' ? 'light' : 'dark'; } catch (e) { return 'dark'; } }
    function applyTheme(t) {
        var light = t === 'light';
        root.classList.toggle('light', light);
        root.classList.toggle('pre-light', light);
        if (document.body) document.body.classList.toggle('light-mode', light);
        var meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', light ? '#ffffff' : '#030B17');
    }
    applyTheme(readTheme());
    // body belum ada bila skrip di <head>; terapkan lagi saat DOM siap
    document.addEventListener('DOMContentLoaded', function () { applyTheme(readTheme()); });

    var nav = document.getElementById('site-nav');
    if (!nav) return;
    var toggle = document.getElementById('snav-toggle');
    var menu = document.getElementById('snav-menu');
    var themeBtn = document.getElementById('snav-theme');
    var dds = [].slice.call(nav.querySelectorAll('.snav-dd'));
    var desktopHover = window.matchMedia('(hover: hover) and (min-width: 992px)');
    var mobile = window.matchMedia('(max-width: 991px)');

    function setDD(dd, open) {
        dd.classList.toggle('is-open', open);
        var b = dd.querySelector('.snav-dd-btn');
        if (b) b.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    function closeAll(except) { dds.forEach(function (d) { if (d !== except) setDD(d, false); }); }
    function setMenu(open) {
        nav.classList.toggle('is-open', open);
        if (toggle) {
            toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
            toggle.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
        }
        if (!open) closeAll();
    }

    if (toggle) toggle.addEventListener('click', function () { setMenu(!nav.classList.contains('is-open')); });

    dds.forEach(function (dd) {
        var btn = dd.querySelector('.snav-dd-btn');
        var links = [].slice.call(dd.querySelectorAll('.snav-sub a'));
        var timer;
        btn.addEventListener('click', function (e) {
            // Mouse di desktop: dropdown sudah terbuka lewat hover, klik tidak boleh menutupnya (e.detail 0 = keyboard)
            if (e.detail > 0 && desktopHover.matches && dd.classList.contains('is-open')) return;
            var open = !dd.classList.contains('is-open'); closeAll(dd); setDD(dd, open);
        });
        btn.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowDown') { e.preventDefault(); closeAll(dd); setDD(dd, true); if (links[0]) links[0].focus(); }
        });
        links.forEach(function (a, i) {
            a.addEventListener('keydown', function (e) {
                if (e.key === 'ArrowDown') { e.preventDefault(); (links[i + 1] || links[0]).focus(); }
                else if (e.key === 'ArrowUp') { e.preventDefault(); (links[i - 1] || links[links.length - 1]).focus(); }
                else if (e.key === 'Home') { e.preventDefault(); links[0].focus(); }
                else if (e.key === 'End') { e.preventDefault(); links[links.length - 1].focus(); }
            });
        });
        dd.addEventListener('mouseenter', function () { if (desktopHover.matches) { clearTimeout(timer); closeAll(dd); setDD(dd, true); } });
        dd.addEventListener('mouseleave', function () { if (desktopHover.matches) { timer = setTimeout(function () { setDD(dd, false); }, 160); } });
        dd.addEventListener('focusout', function (e) {
            if (!dd.contains(e.relatedTarget) && !mobile.matches) setDD(dd, false);
        });
    });

    document.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape') return;
        var openDD = dds.filter(function (d) { return d.classList.contains('is-open'); })[0];
        if (openDD) { setDD(openDD, false); var b = openDD.querySelector('.snav-dd-btn'); if (b) b.focus(); return; }
        if (nav.classList.contains('is-open')) { setMenu(false); if (toggle) toggle.focus(); }
    });
    document.addEventListener('click', function (e) {
        if (!nav.contains(e.target)) { closeAll(); if (mobile.matches) setMenu(false); }
    });
    nav.addEventListener('click', function (e) {
        var a = e.target.closest ? e.target.closest('a[href]') : null;
        if (a) { closeAll(); setMenu(false); }
    });
    mobile.addEventListener && mobile.addEventListener('change', function () { setMenu(false); closeAll(); });

    if (themeBtn) themeBtn.addEventListener('click', function () {
        var next = root.classList.contains('light') ? 'dark' : 'light';
        try { localStorage.setItem(KEY, next); } catch (e) { /* mode privat */ }
        // transisi warna seragam selama ganti tema (kelas dilepas lagi supaya hover biasa tidak terpengaruh)
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            root.classList.add('theme-anim');
            clearTimeout(window.__themeAnim);
            window.__themeAnim = setTimeout(function () { root.classList.remove('theme-anim'); }, 450);
        }
        applyTheme(next);
    });

    // bayangan navbar saat halaman digulir
    var lastY = -1;
    function onScroll() { var y = window.scrollY > 8; if (y !== lastY) { lastY = y; nav.classList.toggle('is-scrolled', y); } }
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

    // penanda halaman aktif (href tanpa hash yang cocok dengan path saat ini)
    var path = location.pathname.replace(/index\.html$/, '').replace(/\/+$/, '') || '/';
    [].slice.call(nav.querySelectorAll('a[href]')).forEach(function (a) {
        var u; try { u = new URL(a.getAttribute('href'), location.origin); } catch (e) { return; }
        if (u.hash || u.origin !== location.origin) return;
        var p = u.pathname.replace(/index\.html$/, '').replace(/\/+$/, '') || '/';
        if (p === path) {
            a.setAttribute('aria-current', 'page');
            var dd = a.closest('.snav-dd');
            if (dd) { var b = dd.querySelector('.snav-dd-btn'); if (b) b.classList.add('is-current'); }
        }
    });
}());
