// Daftar dewan juri. Data ada di /data/judges.json
(function () {
    'use strict';
    var box = document.getElementById('judges');

    function el(tag, className, text) {
        var node = document.createElement(tag);
        if (className) node.className = className;
        if (text) node.textContent = text;
        return node;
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

    function link(url, label) {
        var a = el('a', 'btn', label);
        a.href = url;
        a.target = '_blank';
        a.rel = 'noopener';
        return a;
    }

    function card(j) {
        var art = el('article', 'judge');
        art.appendChild(image(j.foto, 'Foto ' + j.nama, 600, 750));
        var body = el('div');
        (j.event || []).forEach(function (name) { body.appendChild(el('span', 'chip', 'Juri ' + name)); });
        body.appendChild(el('h2', '', j.nama));
        body.appendChild(el('p', 'role', j.jabatan));
        var list = el('ul');
        (j.profil || []).forEach(function (item) { list.appendChild(el('li', '', item)); });
        body.appendChild(list);
        var actions = el('div', 'actions');
        if (j.instagram) actions.appendChild(link(j.instagram, 'Instagram'));
        if (j.linkedin) actions.appendChild(link(j.linkedin, 'LinkedIn'));
        body.appendChild(actions);

        // Poster baru diunduh saat bagian ini dibuka
        if (j.slide && j.slide.length) {
            var details = el('details');
            details.appendChild(el('summary', '', 'Lihat Judges Reveal'));
            details.addEventListener('toggle', function () {
                if (!details.open || details.querySelector('.slides')) return;
                var slides = el('div', 'slides');
                j.slide.forEach(function (src, i) {
                    slides.appendChild(image(src, 'Judges Reveal ' + j.nama + ' ' + (i + 1), 1080, 1350));
                });
                details.appendChild(slides);
            });
            body.appendChild(details);
        }
        art.appendChild(body);
        return art;
    }

    fetch('/data/judges.json', { cache: 'no-cache' })
        .then(function (res) { if (!res.ok) throw new Error(res.status); return res.json(); })
        .then(function (judges) { judges.forEach(function (j) { box.appendChild(card(j)); }); })
        .catch(function () { box.textContent = 'Data juri tidak dapat dimuat.'; });
}());
