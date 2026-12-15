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
            img.width = 700; img.height = 236;
            img.decoding = 'async';
            img.loading = eager ? 'eager' : 'lazy';
            plate.appendChild(img);
        } else {
            plate.classList.add('inst-logo--text');
            plate.appendChild(el('span', '', item.institution_name));
        }
        return plate;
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
