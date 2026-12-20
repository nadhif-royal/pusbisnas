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
]

SPEC = ('<script type="speculationrules">{"prefetch":[{"where":{"and":[{"href_matches":"/*"},'
        '{"not":{"href_matches":"/admin-*"}}]},"eagerness":"moderate"}]}</script>')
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
        # petunjuk performa di <head>: preconnect/modulepreload Firebase (halaman ber-CMS) + speculation rules
        hints = HSTART + '\n' + (HINT_CMS + '\n' if cms else '') + SPEC + '\n' + HEND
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
