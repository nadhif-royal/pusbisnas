#!/usr/bin/env python3
"""Sinkronkan navbar bersama ke semua halaman.

Navbar hidup di satu tempat (template di bawah). Jalankan dari root repo:
    python3 tools/nav_sync.py
Setiap halaman menyimpan navbar di antara penanda NAV:START dan NAV:END.
Tambah halaman baru: masukkan ke PAGES, beri penanda, lalu jalankan skrip ini.
"""
import re, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent

# (file, tautan skip link, memakai CMS Firebase?). Halaman baru cukup ditambahkan di sini.
# Skip link harus path absolut karena sebagian halaman memakai <base href="/">.
PAGES = [
    ('index.html', '/#home', True),
    ('competitions.html', '/competitions.html#main', True),
    ('juri/index.html', '/juri/#main', False),
    ('verify/index.html', '/verify/#main', False),
    ('layanan/index.html', '/layanan/#main', True),
    ('media-partner/index.html', '/media-partner/#main', False),
    ('riwayat/index.html', '/riwayat/#main', True),
    ('faq/index.html', '/faq/#main', False),
    ('nbpc/index.html', '/nbpc/#main', False),
    ('iyec/index.html', '/iyec/#main', False),
]

SPEC = ('<script type="speculationrules">{"prefetch":[{"where":{"and":[{"href_matches":"/*"},'
        '{"not":{"href_matches":"/admin-*"}}]},"eagerness":"moderate"}]}</script>')
# Vercel Web Analytics (tanpa cookie). Aktif setelah Analytics dinyalakan di dashboard Vercel; sebelum itu skrip hanya 404 tanpa efek.
# Sengaja tidak dipasang di verify/<ID>/ agar tautan kredensial pribadi tidak tercatat.
PRELIGHT = ("<script>try{if(localStorage.getItem('theme')==='light')document.documentElement.classList.add('pre-light')}catch(e){}</script>")
ANALYTICS = ('<script>window.va=window.va||function(){(window.va.q=window.va.q||[]).push(arguments)};</script>\n'
             '<script defer src="/_vercel/insights/script.js"></script>')
HINT_CMS = ('<link rel="preconnect" href="https://www.gstatic.com" crossorigin>\n'
            '<link rel="modulepreload" href="https://www.gstatic.com/firebasejs/12.18.0/firebase-app.js">\n'
            '<link rel="modulepreload" href="https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js">')
HSTART, HEND = '<!-- HINTS:START -->', '<!-- HINTS:END -->'
FA = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css'

CARET = '<svg class="snav-caret" viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
SUN = '<svg class="i-sun" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
MOON = '<svg class="i-moon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M20.5 14.2A8.6 8.6 0 0 1 9.8 3.5a8.6 8.6 0 1 0 10.7 10.7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>'

MENU = [
    ('link', 'Beranda', '/'),
    ('dd', 'Tentang', 'dd-tentang', [
        ('Tentang Kami', '/#about', 'Siapa kami dan apa yang kami kerjakan'),
        ('Dampak & Pengakuan', '/#why-us', 'Angka dampak dan pengakuan institusi'),
        ('SDGs', '/#sdgs', 'Target SDGs yang kami dukung'),
        ('Layanan', '/layanan/', 'Spesialisasi dan layanan Pusbisnas'),
        ('Media Partner', '/media-partner/', 'Kolaborasi publikasi event'),
        ('FAQ', '/faq/', 'Pertanyaan yang sering diajukan'),
    ]),
    ('dd', 'Kompetisi', 'dd-kompetisi', [
        ('Kompetisi Aktif', '/#ongoing-competitions', 'Pendaftaran dan program terbaru'),
        ('Semua Program', '/competitions.html', 'Daftar lengkap kompetisi'),
        ('Riwayat Kolaborasi', '/riwayat/', 'Arsip event yang sudah berjalan'),
    ]),
    ('link', 'Dewan Juri', '/juri/'),
    ('link', 'Verifikasi', '/verify/'),
]


def esc(s):
    return s.replace('&', '&amp;')


def build(skip):
    out = []
    out.append('<a class="skip-link" href="%s">Lewati ke konten</a>' % skip)
    out.append('<header class="site-nav" id="site-nav">')
    out.append('  <div class="snav-inner">')
    out.append('    <a class="snav-brand" href="/" aria-label="Pusbisnas, ke beranda"><img src="/assets/logo-pusbisnas-96.webp" width="96" height="96" alt="Pusbisnas"></a>')
    out.append('    <button class="snav-toggle" id="snav-toggle" type="button" aria-label="Buka menu" aria-expanded="false" aria-controls="snav-menu"><span></span><span></span><span></span></button>')
    out.append('    <nav class="snav-menu" id="snav-menu" aria-label="Navigasi utama">')
    out.append('      <ul class="snav-list">')
    for item in MENU:
        if item[0] == 'link':
            out.append('        <li><a class="snav-link" href="%s">%s</a></li>' % (item[2], esc(item[1])))
        else:
            _, label, ident, subs = item
            out.append('        <li class="snav-dd">')
            out.append('          <button class="snav-link snav-dd-btn" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="%s">%s%s</button>' % (ident, esc(label), CARET))
            out.append('          <ul class="snav-sub" id="%s">' % ident)
            for t, href, desc in subs:
                out.append('            <li><a href="%s">%s<small>%s</small></a></li>' % (href, esc(t), esc(desc)))
            out.append('          </ul>')
            out.append('        </li>')
    out.append('        <li class="snav-tools"><a class="snav-cta" href="/#contact">Hubungi Kami</a>'
               '<button class="snav-theme" id="snav-theme" type="button" aria-label="Ganti tema terang atau gelap">%s%s</button></li>' % (SUN, MOON))
    out.append('      </ul>')
    out.append('    </nav>')
    out.append('  </div>')
    out.append('</header>')
    out.append('<script src="/js/nav.js"></script>')
    return '\n'.join(out)


OLD = [
    re.compile(r'[ \t]*<nav class="navbar premium-glass".*?</nav>', re.S),
    re.compile(r'[ \t]*<header class="topbar">.*?</header>', re.S),
]
START, END = '<!-- NAV:START -->', '<!-- NAV:END -->'


FSTART, FEND = '<!-- FOOT:START -->', '<!-- FOOT:END -->'
FOOT_LINKS = [('Beranda', '/'), ('Layanan', '/layanan/'), ('Media Partner', '/media-partner/'), ('Riwayat Kolaborasi', '/riwayat/'),
              ('FAQ', '/faq/'), ('Dewan Juri', '/juri/'), ('Verifikasi Kredensial', '/verify/')]
SV = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">%s</svg>'
ICON_MAIL = SV % '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'
ICON_IG = SV % '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/>'
ICON_LI = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>'
ICON_WA = SV % '<path d="M3 21l1.6-4.8A8.5 8.5 0 1 1 8 19.6z"/><path d="M9 9c.3 2.5 2.5 4.7 6 5.5l1-1.5-2-1-1 .8c-.8-.4-1.6-1.2-2-2l.8-1-1-2z"/>'


def foot():
    links = ''.join('<a href="%s">%s</a>' % (h, t) for t, h in [(a, b) for a, b in FOOT_LINKS])
    return (FSTART + '\n<footer class="sfoot">\n  <div class="sfoot-in">\n    <nav class="sfoot-links" aria-label="Tautan footer">' + links + '</nav>\n'
            '    <div class="sfoot-contact">\n'
            '      <a href="mailto:pusatbisnisnasional@gmail.com">' + ICON_MAIL + '<span>pusatbisnisnasional@gmail.com</span></a>\n'
            '      <a href="https://www.instagram.com/pusbisnas/" target="_blank" rel="noopener noreferrer">' + ICON_IG + '<span>@pusbisnas</span></a>\n'
            '      <a href="https://www.linkedin.com/company/pusat-bisnis-nasional/" target="_blank" rel="noopener noreferrer">' + ICON_LI + '<span>LinkedIn</span></a>\n'
            '      <a href="https://wa.me/628881869180" target="_blank" rel="noopener noreferrer">' + ICON_WA + '<span>0888 1869180</span></a>\n'
            '    </div>\n'
            '    <div class="sfoot-bottom"><span>&copy; 2026 Pusat Bisnis Nasional. All Rights Reserved.</span><span>NIB 0401260002686</span></div>\n'
            '  </div>\n</footer>\n' + FEND)


def main():
    changed = 0
    for rel, skip, cms in PAGES:
        p = ROOT / rel
        if not p.exists():
            print('lewati (belum ada):', rel)
            continue
        raw = p.read_bytes().decode('utf-8')
        nl = '\r\n' if '\r\n' in raw else '\n'
        text = raw.replace('\r\n', '\n')
        block = START + '\n' + build(skip) + '\n' + END
        if START in text:
            text = re.sub(re.escape(START) + '.*?' + re.escape(END), lambda m: block, text, flags=re.S)
        else:
            for pat in OLD:
                if pat.search(text):
                    text = pat.sub(lambda m: block, text, count=1)
                    break
            else:
                sys.exit('navbar lama tidak ditemukan di ' + rel)
        # footer seragam untuk semua subhalaman (beranda punya footer lengkap sendiri)
        if rel != 'index.html':
            fb = foot()
            if FSTART in text:
                text = re.sub(re.escape(FSTART) + '.*?' + re.escape(FEND), lambda m: fb, text, flags=re.S)
            else:
                old = re.search(r'[ \t]*<footer class="(?:footer-premium|foot)">.*?</footer>', text, re.S)
                if old:
                    text = text[:old.start()] + fb + text[old.end():]
                else:
                    text = text.replace('</main>', '</main>\n' + fb, 1)
        # petunjuk performa di <head>: preconnect/modulepreload Firebase (halaman ber-CMS) + speculation rules
        hints = HSTART + '\n' + PRELIGHT + '\n' + (HINT_CMS + '\n' if cms else '') + SPEC + '\n' + ANALYTICS + '\n' + HEND
        if HSTART in text:
            text = re.sub(re.escape(HSTART) + '.*?' + re.escape(HEND), lambda m: hints, text, flags=re.S)
        else:
            text = text.replace('</head>', hints + '\n</head>', 1)
        # Font Awesome dimuat non-blocking (ikon muncul setelah CSS tiba, teks tidak menunggu)
        fa_tag = re.compile(r'(?<!<noscript>)<link rel="stylesheet" href="(https://cdnjs\.cloudflare\.com/ajax/libs/font-awesome/[^"]+)">')
        text = fa_tag.sub(lambda m: '<link rel="stylesheet" href="%s" media="print" onload="this.media=\'all\'">\n<noscript><link rel="stylesheet" href="%s"></noscript>' % (m.group(1), m.group(1)), text)
        # stylesheet nav.css wajib ada di <head>
        if 'href="/css/nav.css' not in text:
            text = text.replace('</head>', '<link rel="stylesheet" href="/css/nav.css">\n</head>', 1)
        p.write_bytes(text.replace('\n', nl).encode('utf-8'))
        changed += 1
        print('ok', rel)
    print('selesai,', changed, 'halaman')


if __name__ == '__main__':
    main()
