(function () {
    var box = document.getElementById('kp-count');
    if (!box) return;
    var end = Date.parse(box.getAttribute('data-deadline'));
    var u = {}; ['d', 'h', 'm', 's'].forEach(function (k) { u[k] = box.querySelector('[data-u="' + k + '"]'); });
    function tick() {
        var ms = Math.max(0, end - Date.now()), s = Math.floor(ms / 1000);
        u.d.textContent = Math.floor(s / 86400); u.h.textContent = String(Math.floor(s % 86400 / 3600)).padStart(2, '0');
        u.m.textContent = String(Math.floor(s % 3600 / 60)).padStart(2, '0'); u.s.textContent = String(s % 60).padStart(2, '0');
        if (ms === 0) { clearInterval(t); box.querySelector('.kp-count-label').textContent = 'Pengumpulan karya telah ditutup'; }
    }
    var t = setInterval(tick, 1000); tick();
    // tandai bagian aktif pada menu anchor
    var links = [].slice.call(document.querySelectorAll('.kp-anchors a'));
    if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) links.forEach(function (a) { a.classList.toggle('is-on', a.getAttribute('href') === '#' + en.target.id); }); }); }, { rootMargin: '-40% 0px -55% 0px' });
        links.forEach(function (a) { var el = document.querySelector(a.getAttribute('href')); if (el) io.observe(el); });
    }
})();
