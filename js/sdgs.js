// Dialog detail SDGs: isi diambil dari <template> yang sudah ada di halaman (tanpa permintaan jaringan).
(function () {
    'use strict';
    var dlg = document.getElementById('sdg-dialog');
    var body = document.getElementById('sdg-dlg-body');
    if (!dlg || !body) return;
    var closeBtn = dlg.querySelector('.sdg-close');
    var opener = null;
    var root = document.documentElement;

    function open(code, btn) {
        var tpl = document.getElementById('tpl-sdg-' + code.replace('.', '-'));
        if (!tpl) return;
        opener = btn || null;
        body.textContent = '';
        body.appendChild(tpl.content.cloneNode(true));
        body.scrollTop = 0;
        var card = btn && btn.closest ? btn.closest('.sdg-card') : null;
        if (card) dlg.style.setProperty('--sdg', card.style.getPropertyValue('--sdg'));
        if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
        root.classList.add('sdg-lock');
    }
    function done() {
        root.classList.remove('sdg-lock');
        if (opener && opener.focus) opener.focus();
    }

    document.addEventListener('click', function (e) {
        var chip = e.target.closest ? e.target.closest('.sdg-chip') : null;
        if (chip) { open(chip.getAttribute('data-sdg'), chip); return; }
        if (e.target === dlg) dlg.close();
    });
    if (closeBtn) closeBtn.addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('close', done);
    dlg.addEventListener('cancel', function () { /* Esc: biarkan perilaku bawaan */ });
}());
