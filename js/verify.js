// Portal verifikasi kredensial Pusbisnas
(function () {
    'use strict';

    // Tombol salin tautan: teks berubah sebentar lalu kembali seperti semula
    document.querySelectorAll('[data-copy]').forEach(function (btn) {
        var original = btn.innerHTML;
        var timer = null;
        btn.addEventListener('click', function () {
            var url = btn.getAttribute('data-copy');
            var done = function () {
                btn.classList.add('is-done');
                btn.textContent = 'Tautan disalin';
                clearTimeout(timer);
                timer = setTimeout(function () { btn.classList.remove('is-done'); btn.innerHTML = original; }, 2200);
            };
            if (navigator.clipboard) {
                navigator.clipboard.writeText(url).then(done, function () { window.prompt('Salin tautan:', url); });
            } else {
                window.prompt('Salin tautan:', url);
            }
        });
    });

    var form = document.getElementById('lookup');
    if (!form) return;

    var $ = function (id) { return document.getElementById(id); };
    var PAGE = 24;
    var state = { events: [], rows: [], tier: 'all', category: '', query: '', shown: PAGE };

    function openCredential(raw) {
        var id = raw.trim().toUpperCase();
        var msg = $('lookup-msg');
        if (!/^[A-Z0-9]+-[A-Z]{2,4}-[A-Z0-9]{4,12}$/.test(id)) {
            msg.textContent = 'Format ID tidak dikenali. Contoh format: IEF26-PART-0001.';
            return;
        }
        var url = '/verify/' + id + '/';
        msg.textContent = 'Memeriksa...';
        fetch(url, { method: 'HEAD' }).then(function (res) {
            if (res.ok) { window.location.href = url; }
            else { msg.textContent = 'Kredensial dengan ID tersebut tidak ditemukan.'; }
        }).catch(function () { msg.textContent = 'Gagal memeriksa. Periksa koneksi lalu coba lagi.'; });
    }

    form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        openCredential($('lookup-id').value);
    });

    var fromQuery = new URLSearchParams(window.location.search).get('id');
    if (fromQuery) { $('lookup-id').value = fromQuery; openCredential(fromQuery); }

    function el(tag, className, text) {
        var node = document.createElement(tag);
        if (className) node.className = className;
        if (text) node.textContent = text;
        return node;
    }

    function render() {
        var q = state.query.toLowerCase();
        var list = state.rows.filter(function (r) {
            return (state.tier === 'all' || r.tier === state.tier) &&
                (!state.category || r.kategori === state.category) &&
                [r.nama, r.tim, r.instansi, r.id].join(' ').toLowerCase().indexOf(q) !== -1;
        });
        var box = $('cards');
        box.textContent = '';
        list.slice(0, state.shown).forEach(function (r) {
            var card = el('a', 'card tier-' + r.tier);
            card.href = '/verify/' + encodeURIComponent(r.id) + '/';
            card.appendChild(el('span', 'card-award', r.predikat));
            card.appendChild(el('strong', '', r.nama));
            card.appendChild(el('span', '', [r.tim, r.instansi].filter(Boolean).join(' · ')));
            card.appendChild(el('small', '', r.kategori));
            box.appendChild(card);
        });
        if (!list.length) {
            box.appendChild(el('p', 'empty', state.rows.length ? 'Tidak ada hasil.' :
                'Direktori pemenang dan finalis akan tampil setelah penjurian selesai. Sertifikat peserta bisa diperiksa dengan memasukkan ID kredensial di atas.'));
        }
        $('more').hidden = list.length <= state.shown;
    }

    function renderTabs(tiers) {
        var box = $('tabs');
        box.textContent = '';
        var entries = [['all', 'Semua']].concat(Object.keys(tiers).map(function (k) { return [k, tiers[k]]; }));
        entries.forEach(function (entry) {
            var btn = el('button', entry[0] === state.tier ? 'tab active' : 'tab', entry[1]);
            btn.type = 'button';
            btn.addEventListener('click', function () {
                state.tier = entry[0];
                state.shown = PAGE;
                renderTabs(tiers);
                render();
            });
            box.appendChild(btn);
        });
    }

    function renderCategories(categories) {
        var box = $('category');
        box.textContent = '';
        box.hidden = categories.length < 2;
        [''].concat(categories).forEach(function (name) {
            var opt = el('option', '', name || 'Semua kategori');
            opt.value = name;
            box.appendChild(opt);
        });
    }

    function loadEvent(code) {
        var ev = state.events.filter(function (e) { return e.code === code; })[0];
        fetch('/data/verify/' + encodeURIComponent(code) + '.json', { cache: 'no-cache' })
            .then(function (res) { if (!res.ok) throw new Error(res.status); return res.json(); })
            .then(function (rows) {
                state.rows = rows;
                state.tier = 'all';
                state.category = '';
                state.shown = PAGE;
                renderCategories(ev.categories || []);
                renderTabs(ev.tiers);
                render();
            })
            .catch(function () { $('cards').textContent = 'Data tidak dapat dimuat.'; });
    }

    $('search').addEventListener('input', function (e) { state.query = e.target.value; state.shown = PAGE; render(); });
    $('event').addEventListener('change', function (e) { loadEvent(e.target.value); });
    $('category').addEventListener('change', function (e) { state.category = e.target.value; state.shown = PAGE; render(); });
    $('more').addEventListener('click', function () { state.shown += PAGE; render(); });

    fetch('/data/verify/events.json', { cache: 'no-cache' })
        .then(function (res) { if (!res.ok) throw new Error(res.status); return res.json(); })
        .then(function (events) {
            if (!events.length) { $('empty').hidden = false; return; }
            state.events = events;
            events.forEach(function (ev) {
                var opt = el('option', '', ev.label);
                opt.value = ev.code;
                $('event').appendChild(opt);
            });
            $('directory').hidden = false;
            loadEvent(events[0].code);
        })
        .catch(function () { $('empty').hidden = false; });
}());
