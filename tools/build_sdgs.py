#!/usr/bin/env python3
"""Bangkitkan section SDGs di index.html dari data/sdgs.json.

    python3 tools/build_sdgs.py

Edit teks di data/sdgs.json, jalankan skrip ini, lalu commit. Section berada di antara penanda
<!-- SDGS:START --> dan <!-- SDGS:END --> pada index.html. Detail tiap target disimpan sebagai
<template> sehingga tidak ada permintaan jaringan saat dialog dibuka.
"""
import json, re, pathlib, html

ROOT = pathlib.Path(__file__).resolve().parent.parent
data = json.loads((ROOT / 'data/sdgs.json').read_text(encoding='utf-8'))
e = lambda s: html.escape(s, quote=True)
tid = lambda code: 'tpl-sdg-' + code.replace('.', '-')


def card(g, theme):
    o = []
    o.append('<article class="sdg-card%s" style="--sdg:%s">' % (' sdg-card-theme' if theme else '', g['color']))
    o.append('  <div class="sdg-card-top">')
    o.append('    <img src="assets/sdg/sdg-%d.webp" width="%d" height="%d" alt="" loading="lazy" decoding="async">' % (g['n'], 56 if theme else 72, 56 if theme else 72))
    o.append('    <div><span class="sdg-no">SDG %d</span><h4>%s</h4></div>' % (g['n'], e(g['name'])))
    o.append('  </div>')
    o.append('  <p class="sdg-blurb">%s</p>' % e(g['blurb']))
    o.append('  <ul class="sdg-chips">')
    for t in g['targets']:
        o.append('    <li><button type="button" class="sdg-chip" data-sdg="%s" aria-haspopup="dialog" aria-label="Target %s: %s. Buka detail"><b>%s</b><span>%s</span></button></li>' % (t['code'], t['code'], e(t['short']), t['code'], e(t['short'])))
    o.append('  </ul>')
    if g.get('note'):
        o.append('  <p class="sdg-note">%s</p>' % e(g['note']))
    o.append('</article>')
    return '\n'.join('            ' + l for l in o)


def template(g, t):
    o = []
    o.append('<template id="%s">' % tid(t['code']))
    o.append('  <header class="sdg-dlg-head" style="--sdg:%s">' % g['color'])
    o.append('    <img src="assets/sdg/sdg-%d.webp" width="64" height="64" alt="">' % g['n'])
    o.append('    <div><p class="sdg-dlg-kicker">Target %s &middot; SDG %d, %s</p><h3 id="sdg-dlg-title">%s</h3></div>' % (t['code'], g['n'], e(g['name']), e(t['short'])))
    o.append('  </header>')
    o.append('  <section><h4>Ringkasan target</h4><p>%s</p></section>' % e(t['ringkasan']))
    o.append('  <section><h4>Relevansi di Pusbisnas</h4><ul>%s</ul></section>' % ''.join('<li>%s</li>' % e(x) for x in t['relevansi']))
    o.append('  <section><h4>Bukti yang dapat diperiksa</h4><ul class="sdg-links">%s</ul></section>' % ''.join('<li><a href="%s">%s</a></li>' % (e(h), e(l)) for l, h in t['bukti']))
    o.append('  <section class="sdg-limit"><h4>Batas klaim</h4><p>%s</p></section>' % e(t['batas']))
    o.append('  <p class="sdg-src"><a href="%s" target="_blank" rel="noopener noreferrer">Teks resmi target di sdgs.un.org</a></p>' % e(g['source']))
    o.append('</template>')
    return '\n'.join('        ' + l for l in o)


core = [g for g in data['goals'] if g['group'] == 'core']
tema = [g for g in data['goals'] if g['group'] == 'tema']
out = []
out.append('    <!-- SDGS:START (dibangkitkan oleh tools/build_sdgs.py dari data/sdgs.json; jangan edit manual) -->')
out.append('    <section id="sdgs" class="sdg-section" aria-labelledby="sdg-title">')
out.append('        <div class="container">')
out.append('            <div class="sdg-head">')
out.append('                <span class="subtitle-gold">Selaras dengan SDGs</span>')
out.append('                <h2 id="sdg-title" class="title-serif">Target SDGs yang Benar-Benar Kami Dukung</h2>')
out.append('                <p>Kami memilih target yang dekat dengan kegiatan kami, lengkap dengan batas klaimnya. Pilih kode target untuk melihat relevansi dan buktinya.</p>')
out.append('            </div>')
out.append('            <h3 class="sdg-group-title">Kontribusi langsung dari kegiatan Pusbisnas</h3>')
out.append('            <div class="sdg-grid sdg-core">')
out.extend(card(g, False) for g in core)
out.append('            </div>')
out.append('            <h3 class="sdg-group-title">Jalur tema kompetisi <small>(bergantung pada gagasan yang diajukan peserta)</small></h3>')
out.append('            <div class="sdg-grid sdg-tema">')
out.extend(card(g, True) for g in tema)
out.append('            </div>')
out.append('            <p class="sdg-disclaimer">%s</p>' % e(data['disclaimer']))
out.append('        </div>')
out.append('        <dialog id="sdg-dialog" class="sdg-dialog" aria-labelledby="sdg-dlg-title">')
out.append('            <button type="button" class="sdg-close" aria-label="Tutup detail">&times;</button>')
out.append('            <div class="sdg-dlg-body" id="sdg-dlg-body"></div>')
out.append('        </dialog>')
for g in data['goals']:
    for t in g['targets']:
        out.append(template(g, t))
out.append('    </section>')
out.append('    <!-- SDGS:END -->')
block = '\n'.join(out)

p = ROOT / 'index.html'
raw = p.read_bytes().decode('utf-8')
nl = '\r\n' if '\r\n' in raw else '\n'
text = raw.replace('\r\n', '\n')
if '<!-- SDGS:START' in text:
    text = re.sub(r'    <!-- SDGS:START.*?<!-- SDGS:END -->', lambda m: block, text, flags=re.S)
else:
    anchor = '    <!-- INSTITUTIONAL RECOGNITION'
    assert text.count(anchor) == 1, 'anchor INSTITUTIONAL tidak ditemukan'
    text = text.replace(anchor, block + '\n\n' + anchor)
p.write_bytes(text.replace('\n', nl).encode('utf-8'))
print('ok', sum(len(g['targets']) for g in data['goals']), 'target')
