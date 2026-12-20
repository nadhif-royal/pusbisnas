// Strip Dewan Juri di beranda: membaca data/judges.json (sumber yang sama dengan /juri/).
// Hanya menampilkan juri yang reveal_at-nya sudah lewat. Tanpa data juri terbuka, section tetap tersembunyi.
(function () {
    'use strict';
    var sec = document.getElementById('juri-home');
    var grid = document.getElementById('jh-grid');
    if (!sec || !grid) return;

    function el(tag, cls, text) {
        var n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text != null) n.textContent = text;
        return n;
    }
    function localPath(u) { return typeof u === 'string' && /^\/assets\/[\w\-./]+$/.test(u) ? u : ''; }

    function card(j) {
        var a = el('article', 'jh-card');
        var src = localPath(j.foto);
        if (src) {
            var ph = el('div', 'jh-photo img-wait');
            var img = document.createElement('img');
            img.src = src;
            img.alt = 'Foto ' + (j.nama || 'juri');
            img.width = 600; img.height = 750;
            img.decoding = 'async';
            img.addEventListener('load', function () { ph.classList.add('is-loaded'); });
            img.addEventListener('error', function () { ph.classList.add('is-loaded'); });
            ph.appendChild(img);
            a.appendChild(ph);
        }
        var body = el('div', 'jh-body');
        var ev = (j.event && j.event[0]) || '';
        if (ev) body.appendChild(el('span', 'jh-pill', 'Juri ' + ev.split(':')[0]));
        body.appendChild(el('h3', '', j.nama || ''));
        if (j.jabatan) body.appendChild(el('p', 'jh-role', j.jabatan));
        if (j.profil && j.profil[0]) body.appendChild(el('p', 'jh-hl', j.profil[0]));
        a.appendChild(body);
        return a;
    }

    fetch('/data/judges.json', { cache: 'no-cache' })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (list) {
            var t = Date.now();
            var open = list.filter(function (j) {
                var at = j.reveal_at ? Date.parse(j.reveal_at) : NaN;
                return isNaN(at) || at <= t;
            }).sort(function (a, b) {
                return (Date.parse(b.reveal_at) || 0) - (Date.parse(a.reveal_at) || 0);
            }).slice(0, 3);
            if (!open.length) return;
            open.forEach(function (j) { grid.appendChild(card(j)); });
            sec.hidden = false;
        })
        .catch(function () { /* section tetap tersembunyi */ });
}());
