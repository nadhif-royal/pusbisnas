// Section "Dukungan Sponsor" di beranda. Data ada di /data/sponsors.json
(function () {
    'use strict';
    var box = document.getElementById('sponsor-list');
    var section = document.getElementById('sponsors');
    if (!box || !section) return;

    function el(tag, cls, text) {
        var n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text) n.textContent = text;
        return n;
    }

    function card(s) {
        var a = el(s.tautan ? 'a' : 'div', 'sponsor-card');
        if (s.tautan) { a.href = s.tautan; a.target = '_blank'; a.rel = 'noopener'; }
        var mark = el('div', 'sponsor-mark');
        if (s.logo) {
            var img = el('img');
            img.src = s.logo; img.alt = 'Logo ' + s.nama; img.loading = 'lazy'; img.decoding = 'async';
            img.width = 160; img.height = 80;
            mark.appendChild(img);
        } else {
            mark.appendChild(el('i', 'fas fa-handshake'));
        }
        a.appendChild(mark);
        a.appendChild(el('span', 'sponsor-role', s.peran));
        a.appendChild(el('h3', '', s.nama));
        if (s.induk) a.appendChild(el('p', 'sponsor-parent', s.induk));
        a.appendChild(el('p', 'sponsor-desc', s.keterangan));
        a.appendChild(el('span', 'sponsor-event', s.event));
        return a;
    }

    fetch('data/sponsors.json', { cache: 'no-cache' })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (list) {
            if (!list.length) { section.hidden = true; return; }
            list.forEach(function (s) { box.appendChild(card(s)); });
        })
        .catch(function () { section.hidden = true; });
}());
