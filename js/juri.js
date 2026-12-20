// Daftar dewan juri. Data ada di /data/judges.json
// Juri dengan reveal_at di masa depan tampil sebagai kartu "Judges Reveal" dengan hitung mundur,
// lalu otomatis berganti menjadi profil lengkap saat waktunya tiba (tanpa reload).
// Foto dan slide juri tidak diunduh sebelum waktunya. Catatan: ini gerbang tampilan, bukan rahasia:
// file data dan aset ada di repositori publik.
(function () {
    'use strict';
    var box = document.getElementById('judges');
    var offset = 0; // selisih jam server dan jam perangkat (ms), supaya jam perangkat yang salah tidak membuka lebih awal
    var groups = [];
    var timer = null;
    var lastMinute = -1;

    function el(tag, className, text) {
        var node = document.createElement(tag);
        if (className) node.className = className;
        if (text) node.textContent = text;
        return node;
    }

    function now() { return Date.now() + offset; }

    function safeUrl(u) {
        try {
            var x = new URL(u, location.href);
            return (x.protocol === 'https:' || x.protocol === 'http:') ? x.href : '';
        } catch (e) { return ''; }
    }

    function image(src, alt, width, height) {
        var img = el('img');
        img.width = width;
        img.height = height;
        img.loading = 'lazy';
        img.decoding = 'async';
        img.alt = alt;
        img.src = src;
        return img;
    }

    var ICONS = {
        instagram: 'M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H7zm5 3.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zm0 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM17.2 6a1 1 0 1 1 0 2 1 1 0 0 1 0-2z',
        linkedin: 'M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3V9.5zm7 0h3.8v1.6h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5c0-1.2 0-2.8-1.7-2.8s-2 1.3-2 2.7V21h-4V9.5z'
    };

    function link(url, label, icon) {
        var href = safeUrl(url);
        if (!href) return null;
        var a = el('a', 'btn');
        a.href = href;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        var NS = 'http://www.w3.org/2000/svg';
        var svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('width', '18'); svg.setAttribute('height', '18');
        svg.setAttribute('aria-hidden', 'true');
        var path = document.createElementNS(NS, 'path');
        path.setAttribute('d', ICONS[icon]);
        path.setAttribute('fill', 'currentColor');
        svg.appendChild(path);
        a.appendChild(svg);
        a.appendChild(document.createTextNode(label));
        return a;
    }

    function card(j) {
        var art = el('article', 'judge');
        var photo = el('div', 'photo');
        photo.appendChild(image(j.foto, 'Foto ' + j.nama, 600, 750));
        art.appendChild(photo);
        var body = el('div', 'info');
        (j.event || []).forEach(function (name) { body.appendChild(el('span', 'chip', 'Juri ' + name)); });
        body.appendChild(el('h2', '', j.nama));
        body.appendChild(el('p', 'role', j.jabatan));
        var list = el('ul');
        (j.profil || []).forEach(function (item) { list.appendChild(el('li', '', item)); });
        body.appendChild(list);
        var actions = el('div', 'actions');
        var ig = j.instagram && link(j.instagram, 'Instagram', 'instagram');
        var li = j.linkedin && link(j.linkedin, 'LinkedIn', 'linkedin');
        if (ig) actions.appendChild(ig);
        if (li) actions.appendChild(li);
        if (actions.children.length) body.appendChild(actions);

        // Baris Judges Reveal: tautan ke postingan (kiri) dan tombol buka poster (kanan).
        // Poster baru diunduh saat bagian ini dibuka.
        var postIg = j.reveal_instagram && link(j.reveal_instagram, 'Post Instagram', 'instagram');
        var postLi = j.reveal_linkedin && link(j.reveal_linkedin, 'Post LinkedIn', 'linkedin');
        var hasSlides = j.slide && j.slide.length;
        if (hasSlides || postIg || postLi) {
            var row = el('div', 'reveal-row');
            if (postIg || postLi) {
                var links = el('div', 'reveal-links');
                if (postIg) links.appendChild(postIg);
                if (postLi) links.appendChild(postLi);
                row.appendChild(links);
            }
            var slides = null;
            if (hasSlides) {
                var details = el('details');
                details.appendChild(el('summary', '', 'Lihat Judges Reveal'));
                row.appendChild(details);
                slides = el('div', 'slides');
                slides.hidden = true;
                details.addEventListener('toggle', function () {
                    slides.hidden = !details.open;
                    if (!details.open || slides.children.length) return;
                    j.slide.forEach(function (src, i) {
                        slides.appendChild(image(src, 'Judges Reveal ' + j.nama + ' ' + (i + 1), 1080, 1350));
                    });
                });
            }
            body.appendChild(row);
            if (slides) body.appendChild(slides);
        }
        art.appendChild(body);
        return art;
    }

    function formatWhen(ms) {
        try {
            var d = new Date(ms);
            var day = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' }).format(d);
            var hm = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Jakarta' }).format(d);
            return day + ', ' + hm + ' WIB';
        } catch (e) { return new Date(ms).toISOString(); }
    }

    function pad(n) { return n < 10 ? '0' + n : String(n); }

    function teaser(group) {
        var sec = el('section', 'teaser');
        sec.setAttribute('aria-label', 'Judges Reveal segera dibuka');
        var ring = el('div', 'teaser-ring');
        ring.setAttribute('aria-hidden', 'true');
        var NS = 'http://www.w3.org/2000/svg';
        var svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        var p = document.createElementNS(NS, 'path');
        p.setAttribute('d', 'M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zm0 2.2c-4 0-7.5 2-7.5 4.8V21h15v-2c0-2.8-3.5-4.8-7.5-4.8z');
        p.setAttribute('fill', 'currentColor');
        svg.appendChild(p);
        ring.appendChild(svg);
        sec.appendChild(ring);
        sec.appendChild(el('p', 'eyebrow', 'Judges Reveal'));
        var ev = (group.judges[0].event && group.judges[0].event[0]) || 'Pusbisnas';
        var many = group.judges.length > 1;
        sec.appendChild(el('h2', '', (many ? group.judges.length + ' Juri ' : 'Juri ') + ev + ' Segera Diumumkan'));
        sec.appendChild(el('p', 'when', 'Dibuka ' + formatWhen(group.at)));

        var count = el('div', 'count');
        count.setAttribute('role', 'timer');
        group.nums = {};
        [['d', 'Hari'], ['h', 'Jam'], ['m', 'Menit'], ['s', 'Detik']].forEach(function (u) {
            var unit = el('div', 'unit');
            var num = el('span', 'num', '00');
            unit.appendChild(num);
            unit.appendChild(el('span', 'lbl', u[1]));
            count.appendChild(unit);
            group.nums[u[0]] = num;
        });
        sec.appendChild(count);
        group.sr = el('p', 'sr-only');
        group.sr.setAttribute('aria-live', 'polite');
        sec.appendChild(group.sr);
        sec.appendChild(el('p', 'hint', 'Halaman ini terbuka otomatis saat waktunya tiba.'));
        group.node = sec;
        return sec;
    }

    function tick() {
        var t = now();
        var minute = Math.floor(t / 60000);
        var pending = false;
        groups.forEach(function (g) {
            if (g.done) return;
            var left = g.at - t;
            if (left <= 0) {
                g.done = true;
                var frag = document.createDocumentFragment();
                g.judges.forEach(function (j) {
                    var c = card(j);
                    c.classList.add('reveal-in');
                    frag.appendChild(c);
                });
                g.node.replaceWith(frag);
                return;
            }
            pending = true;
            var s = Math.floor(left / 1000);
            g.nums.d.textContent = pad(Math.floor(s / 86400));
            g.nums.h.textContent = pad(Math.floor(s % 86400 / 3600));
            g.nums.m.textContent = pad(Math.floor(s % 3600 / 60));
            g.nums.s.textContent = pad(s % 60);
            if (minute !== lastMinute) {
                g.sr.textContent = 'Sisa ' + Math.floor(s / 86400) + ' hari, ' + Math.floor(s % 86400 / 3600) + ' jam, ' + Math.floor(s % 3600 / 60) + ' menit.';
            }
        });
        lastMinute = minute;
        if (!pending && timer) { clearInterval(timer); timer = null; }
    }

    function render(judges) {
        var t = now();
        var map = {};
        var open = [];
        judges.forEach(function (j) {
            var at = j.reveal_at ? Date.parse(j.reveal_at) : NaN;
            if (isNaN(at) || at <= t) { open.push(j); return; }
            (map[at] = map[at] || { at: at, judges: [] }).judges.push(j);
        });
        Object.keys(map).sort(function (a, b) { return a - b; }).forEach(function (k) {
            groups.push(map[k]);
            box.appendChild(teaser(map[k]));
        });
        open.forEach(function (j) { box.appendChild(card(j)); });
        if (groups.length) { tick(); timer = setInterval(tick, 1000); }
    }

    document.addEventListener('visibilitychange', function () { if (!document.hidden && groups.length) tick(); });

    fetch('/data/judges.json', { cache: 'no-cache' })
        .then(function (res) {
            if (!res.ok) throw new Error(res.status);
            var h = res.headers.get('Date');
            var sd = h ? Date.parse(h) + (parseInt(res.headers.get('Age'), 10) || 0) * 1000 : NaN;
            // Dipakai hanya bila jam perangkat meleset lebih dari 1 menit dari jam server
            if (!isNaN(sd) && Math.abs(sd - Date.now()) > 60000) offset = sd - Date.now();
            return res.json();
        })
        .then(render)
        .catch(function () { box.textContent = 'Data juri tidak dapat dimuat.'; });
}());
