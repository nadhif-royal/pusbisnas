/* Carousel testimoni (2-4 kartu per slide) dan animasi muncul saat scroll untuk beranda */
(function () {
  'use strict';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Animasi muncul saat masuk layar
  var rv = [].slice.call(document.querySelectorAll('[data-rv]'));
  if ('IntersectionObserver' in window && !reduce) {
    rv.forEach(function (el, i) { el.classList.add('rv-pre'); el.style.setProperty('--rv-d', (i % 3) * 90 + 'ms'); });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('rv-in'); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    rv.forEach(function (el) { io.observe(el); });
  }

  // Carousel
  document.querySelectorAll('[data-tm]').forEach(function (root) {
    var track = root.querySelector('.tm-track');
    var viewport = root.querySelector('.tm-viewport');
    var cards = [];
    var dotsBox = root.querySelector('.tm-dots');
    var prev = root.querySelector('.tm-prev'), next = root.querySelector('.tm-next');
    var page = 0, per = 3, pages = 1, timer = null, gap = 18;

    function perView() {
      var w = window.innerWidth;
      return w >= 1024 ? 3 : w >= 680 ? 2 : 1;
    }
    function build() {
      cards = [].slice.call(track.children);
      per = perView();
      pages = Math.max(1, Math.ceil(cards.length / per));
      if (page > pages - 1) page = pages - 1;
      var vw = viewport.clientWidth;
      var cw = (vw - gap * (per - 1)) / per;
      cards.forEach(function (c) { c.style.flex = '0 0 ' + cw + 'px'; });
      track.style.gap = gap + 'px';
      track.classList.toggle('tm-static', cards.length <= per);
      dotsBox.innerHTML = '';
      for (var i = 0; i < pages; i++) {
        var b = document.createElement('button');
        b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-label', 'Halaman ' + (i + 1));
        (function (n) { b.addEventListener('click', function () { go(n, true); }); })(i);
        dotsBox.appendChild(b);
      }
      root.classList.toggle('tm-single', pages === 1);
      go(page, false);
    }
    function go(n, user) {
      page = (n + pages) % pages;
      var cw = cards[0].getBoundingClientRect().width;
      var shift = pages === 1 ? 0 : Math.min(page * per, cards.length - per) * (cw + gap);
      track.style.transform = 'translateX(' + (-shift) + 'px)';
      var first = pages === 1 ? 0 : Math.min(page * per, cards.length - per);
      cards.forEach(function (c, i) {
        var on = i >= first && i < first + per;
        c.classList.toggle('tm-off', !on);
        c.setAttribute('aria-hidden', on ? 'false' : 'true');
      });
      [].forEach.call(dotsBox.children, function (d, i) {
        d.classList.toggle('on', i === page); d.setAttribute('aria-selected', i === page ? 'true' : 'false');
      });
      if (user) restart();
    }
    function restart() {
      clearInterval(timer);
      if (pages > 1 && !reduce) timer = setInterval(function () { go(page + 1, false); }, 6500);
    }
    prev.addEventListener('click', function () { go(page - 1, true); });
    next.addEventListener('click', function () { go(page + 1, true); });
    root.addEventListener('mouseenter', function () { clearInterval(timer); });
    root.addEventListener('mouseleave', restart);
    root.addEventListener('focusin', function () { clearInterval(timer); });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') go(page - 1, true);
      if (e.key === 'ArrowRight') go(page + 1, true);
    });

    // Geser dengan sentuhan
    var sx = null;
    viewport.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    viewport.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx; sx = null;
      if (Math.abs(dx) > 40) go(page + (dx < 0 ? 1 : -1), true);
    }, { passive: true });

    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(build, 120); });
    build(); restart();
  });
})();
