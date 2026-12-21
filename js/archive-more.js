// "Riwayat Event Kolaborasi": tampilkan 3 event teratas, sisanya muncul setelah tombol diklik.
// Kartu dirender js/cms.js dari Firestore; file ini hanya mengamati hasilnya dan TIDAK mengubah cms.js.
// Kartu yang disembunyikan memakai display:none, jadi counter angka dan animasi AOS di dalamnya baru jalan saat dibuka.
(function () {
    'use strict';
    var MIN_VISIBLE = 3;
    var box = document.getElementById('arsip-dinamis');
    if (!box) return;
    var expanded = false;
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

    function heads() { return [].slice.call(box.children).filter(function (n) { return n.classList.contains('arsip-group-head'); }); }
    // Jumlah kartu yang tampil: minimal 3, dan semua event di laci pertama (Official) selalu tampil
    function visibleCount(list) {
        var first = box.querySelector('.arsip-group-head');
        var second = first ? heads()[1] : null;
        var n = 0;
        if (second) { list.forEach(function (c) { if (c.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING) n++; }); }
        return Math.max(MIN_VISIBLE, n);
    }
    // Judul laci disembunyikan bila semua kartu di bawahnya tersembunyi
    function syncHeads() {
        heads().forEach(function (h) {
            var n = h.nextElementSibling, any = false;
            while (n && !n.classList.contains('arsip-group-head')) { if (n.classList.contains('project-card') && !n.classList.contains('is-archive-hidden')) any = true; n = n.nextElementSibling; }
            h.classList.toggle('is-archive-hidden', !any);
        });
    }

    function cards() { return [].slice.call(box.children).filter(function (n) { return n.classList.contains('project-card'); }); }

    function apply() {
        scheduled = false;
        var list = cards();
        var more = box.querySelector('.archive-more');
        var less = box.querySelector('.archive-less');
        var VISIBLE = visibleCount(list);
        if (list.length <= VISIBLE) { if (more) more.remove(); if (less) less.remove(); syncHeads(); return; }

        var hidden = list.slice(VISIBLE);
        if (!expanded) {
            var changed = false;
            hidden.forEach(function (c) { if (!c.classList.contains('is-archive-hidden')) { stash(c); c.classList.add('is-archive-hidden'); changed = true; } });
            if (changed) refreshAOS();
            if (less) less.remove();
            if (!more) {
                more = document.createElement('div');
                more.className = 'archive-more';
                more.appendChild(button('Lihat ' + hidden.length + ' Event Lainnya', false, expand));
                list[VISIBLE - 1].after(more);
            }
        }
        syncHeads();
    }

    function expand() {
        expanded = true;
        var list = cards();
        var more = box.querySelector('.archive-more');
        if (more) more.remove();
        list.forEach(function (c) { unstash(c); c.classList.remove('is-archive-hidden'); });
        syncHeads();
        refreshAOS();
        var less = document.createElement('div');
        less.className = 'archive-less';
        less.appendChild(button('Tampilkan Lebih Sedikit', true, collapse));
        box.appendChild(less);
    }

    function collapse() {
        expanded = false;
        var less = box.querySelector('.archive-less');
        if (less) less.remove();
        apply();
        refreshAOS();
        var sec = document.getElementById('projects');
        if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    new MutationObserver(function () {
        if (scheduled) return;
        scheduled = true;
        requestAnimationFrame(apply);
    }).observe(box, { childList: true });
    apply();
    // Gambar/font yang selesai dimuat belakangan juga mengubah tinggi halaman
    window.addEventListener('load', refreshAOS);
}());
