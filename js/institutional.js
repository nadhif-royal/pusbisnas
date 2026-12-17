// Section "Institutional Recognition" di beranda. Data: /data/institutional-highlights.json
// Tidak memakai Firestore: tidak ada read tambahan, tidak menyentuh CMS. Semua teks lewat textContent.
(function () {
    'use strict';
    var section = document.getElementById('institutional');
    var featuredBox = document.getElementById('inst-featured');
    var gridBox = document.getElementById('inst-grid');
    if (!section || !featuredBox || !gridBox) return;

    function el(tag, cls, text) {
        var n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text) n.textContent = text;
        return n;
    }

    function safeUrl(u) {
        try {
            var x = new URL(u, location.href);
            return (x.protocol === 'https:' || x.protocol === 'http:') ? x.href : '';
        } catch (e) { return ''; }
    }

    function logo(item, eager) {
        var plate = el('div', 'inst-logo');
        if (item.logo_url) {
            var img = el('img');
            img.src = item.logo_url;
            img.alt = 'Logo ' + item.institution_name + (item.sub_label ? ' (' + item.sub_label + ')' : '');
            img.width = item.logo_w || 700; img.height = item.logo_h || 236;
            img.decoding = 'async';
            img.loading = eager ? 'eager' : 'lazy';
            plate.appendChild(img);
            // Logo pendamping (mis. institusi induk) di bawah logo utama, ukuran lebih kecil
            if (item.logo_secondary_url) {
                plate.classList.add('inst-logo--stack');
                plate.appendChild(el('span', 'inst-logo-divider'));
                var img2 = el('img', 'inst-logo-secondary');
                img2.src = item.logo_secondary_url;
                img2.alt = item.logo_secondary_alt || '';
                img2.width = item.logo_secondary_w || 300; img2.height = item.logo_secondary_h || 92;
                img2.decoding = 'async';
                img2.loading = eager ? 'eager' : 'lazy';
                plate.appendChild(img2);
            }
        } else {
            plate.classList.add('inst-logo--text');
            plate.appendChild(el('span', '', item.institution_name));
        }
        return plate;
    }

    // Lencana sorotan (klaim dari institusi itu sendiri) beserta sumbernya
    function highlight(item) {
        if (!item.highlight_text) return null;
        var wrap = el('div', 'inst-highlight-wrap');
        var pill = el('p', 'inst-highlight');
        var ns = 'http://www.w3.org/2000/svg';
        var svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('class', 'inst-highlight-icon');
        var path = document.createElementNS(ns, 'path');
        path.setAttribute('fill', 'currentColor');
        path.setAttribute('d', 'M7 3h10v2h3v3a4 4 0 0 1-4 4h-.35A5 5 0 0 1 13 14.9V17h3v2H8v-2h3v-2.1A5 5 0 0 1 8.35 12H8a4 4 0 0 1-4-4V5h3V3Zm-1 4v1a2 2 0 0 0 2 2V7H6Zm12 0h-2v3a2 2 0 0 0 2-2V7Z');
        svg.appendChild(path);
        pill.appendChild(svg);
        pill.appendChild(el('span', '', item.highlight_text));
        wrap.appendChild(pill);
        var src = safeUrl(item.highlight_source_url);
        if (item.highlight_source_label) {
            var note = el('p', 'inst-highlight-src');
            if (src) {
                var a = el('a', '', item.highlight_source_label + ' ↗');
                a.href = src; a.target = '_blank'; a.rel = 'noopener noreferrer';
                note.appendChild(a);
            } else { note.textContent = item.highlight_source_label; }
            wrap.appendChild(note);
        }
        return wrap;
    }

    function cta(item) {
        var href = safeUrl(item.proof_url);
        if (!href) return null;
        var a = el('a', 'inst-cta', 'Lihat Publikasi Resmi ↗');
        a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer';
        return a;
    }

    function featuredCard(item) {
        var card = el('article', 'inst-card inst-card--featured');
        var left = el('div', 'inst-side');
        left.appendChild(logo(item, false));
        left.appendChild(el('span', 'inst-badge', item.badge_text));
        var right = el('div', 'inst-body');
        right.appendChild(el('h3', 'inst-name', item.institution_name));
        if (item.sub_label) right.appendChild(el('p', 'inst-sub', item.sub_label));
        var hl = highlight(item); if (hl) right.appendChild(hl);
        right.appendChild(el('p', 'inst-desc', item.description));
        if (item.event_name) right.appendChild(el('p', 'inst-event', item.event_name));
        var c = cta(item); if (c) right.appendChild(c);
        card.appendChild(left); card.appendChild(right);
        return card;
    }

    function smallCard(item) {
        var card = el('article', 'inst-card inst-card--small');
        card.appendChild(logo(item, false));
        card.appendChild(el('span', 'inst-badge', item.badge_text));
        card.appendChild(el('h3', 'inst-name', item.institution_name));
        if (item.sub_label) card.appendChild(el('p', 'inst-sub', item.sub_label));
        var hl2 = highlight(item); if (hl2) card.appendChild(hl2);
        card.appendChild(el('p', 'inst-desc', item.description));
        var c = cta(item); if (c) card.appendChild(c);
        return card;
    }

    fetch('data/institutional-highlights.json', { cache: 'no-cache' })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (list) {
            if (!Array.isArray(list) || !list.length) { section.hidden = true; return; }
            var featured = list.filter(function (i) { return i.featured; });
            var rest = list.filter(function (i) { return !i.featured; });
            // Tanpa item featured: item pertama dipakai sebagai featured.
            if (!featured.length) featured = [rest.shift()];
            // Featured berlebih ikut ke grid supaya hanya satu kartu lebar.
            rest = featured.slice(1).concat(rest);
            featuredBox.appendChild(featuredCard(featured[0]));
            if (rest.length) {
                rest.forEach(function (i) { gridBox.appendChild(smallCard(i)); });
                gridBox.classList.add(rest.length === 1 ? 'inst-grid--one' : 'inst-grid--multi');
            } else {
                gridBox.hidden = true;
            }
        })
        .catch(function () { section.hidden = true; });
}());
