// Kartu bagikan prestasi: dibuat sepenuhnya di perangkat peserta (canvas), tanpa kirim data ke server.
(function () {
    'use strict';

    var art = document.querySelector('.credential[data-share-id]');
    var openBtn = document.getElementById('share-open');
    var dlg = document.getElementById('share-dialog');
    if (!art || !openBtn || !dlg || !dlg.showModal || !document.createElement('canvas').getContext) return;
    openBtn.hidden = false;

    var d = art.dataset;
    var data = {
        name: d.shareName, award: d.shareAward, event: d.shareEvent, id: d.shareId,
        url: d.shareUrl, badge: d.shareBadge, accent: d.shareAccent || '#E5C365',
        caption: d.shareCaption
    };
    var NAVY = '#030B17', CARD = '#0A192F', GOLD = '#C89D28', GOLD_L = '#E5C365';
    var FORMATS = {
        feed: { w: 1080, h: 1350, top: 84, badge: 600, panelY: 1086, label: 'Feed 4:5' },
        story: { w: 1080, h: 1920, top: 250, badge: 760, panelY: 1404, label: 'Story 9:16' }
    };
    var current = 'feed';
    var canvas = document.getElementById('share-canvas');
    var ctx = canvas.getContext('2d');
    var cache = {};
    var qrReady = null;

    function loadImage(src) {
        if (cache[src]) return cache[src];
        cache[src] = new Promise(function (resolve, reject) {
            var img = new Image();
            img.onload = function () { resolve(img); };
            img.onerror = reject;
            img.src = src;
        });
        return cache[src];
    }

    function loadQr() {
        if (qrReady) return qrReady;
        qrReady = new Promise(function (resolve, reject) {
            if (window.qrcode) return resolve();
            var s = document.createElement('script');
            s.src = '/js/vendor/qrcode-generator.min.js';
            s.onload = resolve;
            s.onerror = reject;
            document.head.appendChild(s);
        });
        return qrReady;
    }

    function loadFonts() {
        if (!document.fonts || !document.fonts.load) return Promise.resolve();
        return Promise.all([
            document.fonts.load('700 64px "Playfair Display"'),
            document.fonts.load('600 30px Poppins'),
            document.fonts.load('400 28px Poppins')
        ]).catch(function () {});
    }

    function roundRect(x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    }

    // Pecah teks menjadi baris sesuai lebar; hasil dibatasi maxLines (sisa dipotong dengan elipsis)
    function wrap(text, maxW, maxLines) {
        var words = text.split(/\s+/), lines = [], line = '';
        words.forEach(function (w) {
            var test = line ? line + ' ' + w : w;
            if (ctx.measureText(test).width <= maxW || !line) { line = test; }
            else { lines.push(line); line = w; }
        });
        if (line) lines.push(line);
        if (lines.length > maxLines) {
            lines = lines.slice(0, maxLines);
            var last = lines[maxLines - 1];
            while (last.length > 1 && ctx.measureText(last + '...').width > maxW) last = last.slice(0, -1);
            lines[maxLines - 1] = last.replace(/\s+$/, '') + '...';
        }
        return lines;
    }

    function drawQr(x, y, size) {
        var qr = window.qrcode(0, 'M');
        qr.addData(data.url);
        qr.make();
        var n = qr.getModuleCount(), quiet = 2, cell = size / (n + quiet * 2);
        ctx.fillStyle = '#fff';
        roundRect(x, y, size, size, 14);
        ctx.fill();
        ctx.fillStyle = '#030B17';
        for (var r = 0; r < n; r++) {
            for (var c = 0; c < n; c++) {
                if (qr.isDark(r, c)) {
                    ctx.fillRect(Math.floor(x + (c + quiet) * cell), Math.floor(y + (r + quiet) * cell),
                        Math.ceil(cell), Math.ceil(cell));
                }
            }
        }
    }

    var drawToken = 0;
    function draw() {
        var token = ++drawToken;
        var f = FORMATS[current], W = f.w, H = f.h, M = 72;
        canvas.width = W;
        canvas.height = H;

        // Latar: navy dengan cahaya emas halus
        var bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#0B1E3A');
        bg.addColorStop(1, NAVY);
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
        var glow = ctx.createRadialGradient(W / 2, f.top + f.badge / 2 + 60, 40, W / 2, f.top + f.badge / 2 + 60, W * 0.72);
        glow.addColorStop(0, 'rgba(200,157,40,.30)');
        glow.addColorStop(1, 'rgba(200,157,40,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, W, H);

        // Bingkai tipis berwarna sesuai tier
        ctx.strokeStyle = data.accent;
        ctx.globalAlpha = .55;
        ctx.lineWidth = 3;
        roundRect(28, 28, W - 56, H - 56, 36);
        ctx.stroke();
        ctx.globalAlpha = 1;

        return Promise.all([loadImage('/assets/logo-pusbisnas-96.webp'), loadImage(data.badge)]).then(function (imgs) {
            if (token !== drawToken) return;
            // Header
            var hy = f.top;
            ctx.fillStyle = '#fff';
            roundRect(M, hy, 72, 72, 16);
            ctx.fill();
            ctx.drawImage(imgs[0], M + 6, hy + 6, 60, 60);
            ctx.textBaseline = 'middle';
            ctx.textAlign = 'left';
            ctx.fillStyle = '#fff';
            ctx.font = '600 30px Poppins, sans-serif';
            ctx.fillText('PUSAT BISNIS NASIONAL', M + 94, hy + 24);
            ctx.fillStyle = '#94A3B8';
            ctx.font = '400 24px Poppins, sans-serif';
            ctx.fillText('Kredensial resmi terverifikasi', M + 94, hy + 54);

            // Ukur teks lebih dulu, lalu sesuaikan ukuran badge agar tidak menabrak panel
            ctx.textAlign = 'center';
            ctx.textBaseline = 'alphabetic';
            var nameW = W - M * 2, size = 68, lines;
            for (; size >= 44; size -= 2) {
                ctx.font = '700 ' + size + 'px "Playfair Display", Georgia, serif';
                lines = wrap(data.name, nameW, 9);
                if (lines.length <= 2) break;
            }
            if (lines.length > 2) { size = 44; ctx.font = '700 44px "Playfair Display", Georgia, serif'; lines = wrap(data.name, nameW, 3); }
            var lh = size * 1.2;
            ctx.font = '600 40px Poppins, sans-serif';
            var award = wrap(data.award, nameW, 2);
            ctx.font = '400 27px Poppins, sans-serif';
            var ev = wrap(data.event, nameW, 2);
            var stack = (lines.length - 1) * lh + 62 + (award.length - 1) * 52 + 52 + (ev.length - 1) * 38;

            var by = f.top + 72 + 34;
            var badge = Math.max(380, Math.min(f.badge, f.panelY - 40 - stack - 88 - by));
            ctx.save();
            ctx.shadowColor = 'rgba(0,0,0,.45)';
            ctx.shadowBlur = 40;
            ctx.shadowOffsetY = 18;
            ctx.drawImage(imgs[1], (W - badge) / 2, by, badge, badge);
            ctx.restore();

            var y = by + badge + 88;
            ctx.font = '700 ' + size + 'px "Playfair Display", Georgia, serif';
            ctx.fillStyle = '#fff';
            lines.forEach(function (l, i) { ctx.fillText(l, W / 2, y + i * lh); });
            y += (lines.length - 1) * lh;

            ctx.font = '600 40px Poppins, sans-serif';
            ctx.fillStyle = data.accent;
            award.forEach(function (l, i) { ctx.fillText(l, W / 2, y + 62 + i * 52); });
            y += 62 + (award.length - 1) * 52;

            ctx.font = '400 27px Poppins, sans-serif';
            ctx.fillStyle = '#CBD5E1';
            ev.forEach(function (l, i) { ctx.fillText(l, W / 2, y + 52 + i * 38); });

            // Panel verifikasi
            var py = f.panelY, ph = 168;
            ctx.fillStyle = CARD;
            ctx.strokeStyle = 'rgba(200,157,40,.35)';
            ctx.lineWidth = 2;
            roundRect(M, py, W - M * 2, ph, 22);
            ctx.fill();
            ctx.stroke();
            drawQr(M + 18, py + 18, ph - 36);
            var tx = M + ph + 8;
            ctx.textAlign = 'left';
            ctx.fillStyle = GOLD_L;
            ctx.font = '600 26px Poppins, sans-serif';
            ctx.fillText('Cek keaslian kredensial ini', tx, py + 58);
            ctx.fillStyle = '#fff';
            ctx.font = '600 29px Poppins, sans-serif';
            var short = data.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
            if (ctx.measureText(short).width > W - M - tx - 24) ctx.font = '600 22px Poppins, sans-serif';
            ctx.fillText(short, tx, py + 100);
            ctx.fillStyle = '#94A3B8';
            ctx.font = '400 24px Poppins, sans-serif';
            ctx.fillText('ID ' + data.id, tx, py + 136);

            ctx.textAlign = 'center';
            ctx.fillStyle = '#64748B';
            ctx.font = '400 22px Poppins, sans-serif';
            ctx.fillText('Diterbitkan oleh Pusat Bisnis Nasional  |  NIB 0401260002686', W / 2, py + ph + 46);
            prepareBlob();
        });
    }

    function render() {
        return Promise.all([loadFonts(), loadQr()]).then(draw);
    }

    // Blob disiapkan sesudah render supaya navigator.share() bisa dipanggil langsung saat diketuk
    // (iOS Safari membatalkan share jika ada jeda asinkron setelah gestur pengguna).
    var cachedBlob = null;
    function prepareBlob() {
        cachedBlob = null;
        var tk = drawToken;
        canvas.toBlob(function (b) { if (tk === drawToken) cachedBlob = b; }, 'image/png');
    }
    function toBlob() {
        if (cachedBlob) return Promise.resolve(cachedBlob);
        return new Promise(function (resolve) { canvas.toBlob(resolve, 'image/png'); });
    }

    var status = document.getElementById('share-status');
    function say(msg) { status.textContent = msg; }

    openBtn.addEventListener('click', function () {
        dlg.showModal();
        say('Menyiapkan kartu...');
        render().then(function () { say(''); }, function () { say('Kartu gagal dibuat. Muat ulang halaman lalu coba lagi.'); });
    });
    dlg.querySelectorAll('[data-format]').forEach(function (b) {
        b.addEventListener('click', function () {
            current = b.getAttribute('data-format');
            dlg.querySelectorAll('[data-format]').forEach(function (x) {
                x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
                x.classList.toggle('active', x === b);
            });
            render();
        });
    });
    dlg.querySelector('[data-close]').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });

    document.getElementById('share-download').addEventListener('click', function () {
        toBlob().then(function (blob) {
            var a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = data.id + '-' + current + '.png';
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
            say('Kartu diunduh.');
        });
    });

    var shareBtn = document.getElementById('share-native');
    if (navigator.canShare && navigator.share) {
        shareBtn.hidden = false;
        var doShare = function (blob) {
            var file = new File([blob], data.id + '-' + current + '.png', { type: 'image/png' });
            if (!navigator.canShare({ files: [file] })) { say('Perangkat ini belum mendukung bagikan langsung. Gunakan Unduh kartu.'); return; }
            return navigator.share({ files: [file], text: data.caption }).catch(function (err) {
                if (err && err.name !== 'AbortError') say('Gagal membuka menu bagikan. Gunakan Unduh kartu.');
            });
        };
        shareBtn.addEventListener('click', function () {
            if (cachedBlob) { doShare(cachedBlob); return; }
            toBlob().then(doShare);
        });
    }

    document.getElementById('share-caption').addEventListener('click', function () {
        var btn = this;
        var done = function () { say('Caption disalin. Tempel di unggahan Anda.'); };
        if (navigator.clipboard) navigator.clipboard.writeText(data.caption).then(done, function () { window.prompt('Salin caption:', data.caption); });
        else window.prompt('Salin caption:', data.caption);
        btn.blur();
    });
}());
