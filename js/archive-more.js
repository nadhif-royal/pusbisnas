// "Riwayat Event Kolaborasi": tampilkan 5 event teratas per laci, sisanya muncul setelah tombol diklik.
// Kartu dirender js/cms.js dari Firestore; file ini hanya mengamati hasilnya dan TIDAK mengubah cms.js.
// Kartu yang disembunyikan memakai display:none, jadi counter angka dan animasi AOS di dalamnya baru jalan saat dibuka.
(function () {
    'use strict';
    var VISIBLE = 5;
    var box = document.getElementById("arsip-dinamis");
    if (!box) return;
    var scheduled = false;
    var NS = 'http://www.w3.org/2000/svg';

    function chevron(up) {
        var svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '2.2');
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('stroke-linejoin', 'round');
        svg.setAttribute('aria-hidden', 'true');
        var p = document.createElementNS(NS, 'path');
        p.setAttribute('d', up ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6');
        svg.appendChild(p);
        return svg;
    }

    function button(text, up, onClick) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'archive-btn';
        b.appendChild(document.createTextNode(text));
        b.appendChild(chevron(up));
        b.addEventListener('click', onClick);
        return b;
    }

    // data-aos dicabut dari kartu tersembunyi supaya animasi masuknya baru berjalan saat dibuka
    function stash(card) {
        card.querySelectorAll('[data-aos]').forEach(function (n) { n.setAttribute('data-aos-stash', n.getAttribute('data-aos')); });
        if (card.hasAttribute('data-aos')) card.setAttribute('data-aos-stash', card.getAttribute('data-aos'));
        [card].concat([].slice.call(card.querySelectorAll('[data-aos-stash]'))).forEach(function (n) {
            n.removeAttribute('data-aos');
            n.classList.remove('aos-init', 'aos-animate');
        });
    }
    function unstash(card) {
        [card].concat([].slice.call(card.querySelectorAll('[data-aos-stash]'))).forEach(function (n) {
            var v = n.getAttribute('data-aos-stash');
            if (v) { n.setAttribute('data-aos', v); n.removeAttribute('data-aos-stash'); }
        });
    }

    // Posisi elemen AOS dihitung ulang setiap tinggi halaman berubah (kartu disembunyikan/dibuka).
    // Tanpa ini, bagian di bawahnya (institusi, footer) tetap transparan karena AOS memakai posisi lama.
    function refreshAOS() {
        if (window.AOS && typeof window.AOS.refreshHard === 'function') window.AOS.refreshHard();
    }

    function kids() { return [].slice.call(box.children); }

    // Kelompokkan anak #arsip-dinamis per laci: tiap judul laci (.arsip-group-head) memulai kelompok baru.
    // Tanpa judul laci, semua kartu dianggap satu kelompok.
    function groups() {
        var out = [], cur = { head: null, cards: [] };
        kids().forEach(function (n) {
            if (n.classList.contains('arsip-group-head')) {
                if (cur.head || cur.cards.length) out.push(cur);
                cur = { head: n, cards: [] };
            } else if (n.classList.contains('project-card')) cur.cards.push(n);
        });
        if (cur.head || cur.cards.length) out.push(cur);
        return out;
    }
    function keyOf(g) { return g.head ? g.head.textContent.trim() : '_'; }
    var open = {};

    function apply() {
        scheduled = false;
        mo.disconnect();
        [].slice.call(box.querySelectorAll('.archive-more, .archive-less')).forEach(function (n) { n.remove(); });
        var changed = false;
        groups().forEach(function (g) {
            var key = keyOf(g);
            if (g.cards.length <= VISIBLE) { g.cards.forEach(function (c) { if (c.classList.contains('is-archive-hidden')) { unstash(c); c.classList.remove('is-archive-hidden'); changed = true; } }); return; }
            var hidden = g.cards.slice(VISIBLE);
            if (open[key]) {
                g.cards.forEach(function (c) { if (c.classList.contains('is-archive-hidden')) { unstash(c); c.classList.remove('is-archive-hidden'); changed = true; } });
                var less = document.createElement('div');
                less.className = 'archive-less';
                less.appendChild(button('Tampilkan Lebih Sedikit', true, function () { open[key] = false; apply(); refreshAOS(); if (g.head) g.head.scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
                g.cards[g.cards.length - 1].after(less);
            } else {
                hidden.forEach(function (c) { if (!c.classList.contains('is-archive-hidden')) { stash(c); c.classList.add('is-archive-hidden'); changed = true; } });
                var more = document.createElement('div');
                more.className = 'archive-more';
                more.appendChild(button('Lihat ' + hidden.length + ' Event Lainnya', false, function () { open[key] = true; apply(); refreshAOS(); }));
                g.cards[VISIBLE - 1].after(more);
            }
        });
        if (changed) refreshAOS();
        observe();
    }

    var mo = new MutationObserver(function () {
        if (scheduled) return;
        scheduled = true;
        requestAnimationFrame(apply);
    });
    function observe() { mo.observe(box, { childList: true }); }
    observe();
    apply();
    // Gambar/font yang selesai dimuat belakangan juga mengubah tinggi halaman
    window.addEventListener('load', refreshAOS);
}());
