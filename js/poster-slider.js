/* Slider poster multi-slide (kartu Ongoing dan pop-up). Memakai scroll-snap; elemen dibuat ulang oleh cms.js, jadi pakai delegasi event. */
(function () {
  'use strict';
  function info(root) {
    var t = root.querySelector('.ps-track');
    var w = t.clientWidth || 1;
    return { t: t, w: w, n: t.children.length, i: Math.round(t.scrollLeft / w) };
  }
  function sync(root) {
    var f = info(root);
    var i = Math.max(0, Math.min(f.n - 1, f.i));
    root.querySelectorAll('.ps-dot').forEach(function (d, k) { d.classList.toggle('on', k === i); });
    var c = root.querySelector('.ps-count'); if (c) c.textContent = (i + 1) + '/' + f.n;
    root.classList.toggle('at-start', i === 0);
    root.classList.toggle('at-end', i === f.n - 1);
  }
  function go(root, i) {
    var f = info(root);
    i = Math.max(0, Math.min(f.n - 1, i));
    f.t.scrollTo({ left: i * f.w, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.ps-btn, .ps-dot');
    if (!b) return;
    var root = b.closest('[data-ps]'); if (!root) return;
    e.preventDefault(); e.stopPropagation();
    var cur = info(root).i;
    if (b.classList.contains('ps-dot')) go(root, +b.dataset.i);
    else go(root, cur + (b.classList.contains('ps-next') ? 1 : -1));
  });
  document.addEventListener('scroll', function (e) {
    var t = e.target;
    if (t && t.classList && t.classList.contains('ps-track')) sync(t.parentNode);
  }, true);
  document.addEventListener('keydown', function (e) {
    var t = e.target;
    if (!t.classList || !t.classList.contains('ps-track')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(t.parentNode, info(t.parentNode).i + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(t.parentNode, info(t.parentNode).i - 1); }
  });
})();
