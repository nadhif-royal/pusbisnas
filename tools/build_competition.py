#!/usr/bin/env python3
"""Bangun halaman kompetisi sendiri (mis. /nbpc/) dari tools/competitions/<nama>.json.

Pakai: python3 tools/build_competition.py nbpc2027 && python3 tools/nav_sync.py
Draf (published=false) mendapat noindex, tidak masuk sitemap, dan banner draf.
Setelah guidebook final: cocokkan data, set published=true, jalankan ulang, tambahkan URL ke sitemap.xml,
lalu isi kolom "Halaman Resmi Kompetisi" di admin CMS agar tombol muncul di kartu Ongoing.
"""
import json, sys, html
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
e = lambda s: html.escape(str(s), quote=True)

def build(cfg):
    slug = cfg['slug']; pub = cfg.get('published', False)
    url = 'https://www.pusbisnas.com/%s/' % slug
    sec = []
    nav_items = [('ringkasan', 'Ringkasan'), ('peserta', 'Peserta'), ('jadwal', 'Jadwal'), ('biaya', 'Biaya'), ('hadiah', 'Penghargaan'), ('penilaian', 'Penilaian'), ('faq', 'FAQ')]
    ctas = ''.join('<a class="kp-btn%s" href="%s" target="_blank" rel="noopener noreferrer">%s</a>' % (' kp-btn-main' if c.get('primary') else '', e(c['href']), e(c['label'])) for c in cfg['ctas'])
    facts = ''.join('<li><span>%s</span><strong>%s</strong></li>' % (e(k), e(v)) for k, v in cfg['facts'])
    sec.append('''<section class="kp-hero" id="ringkasan">
  <div class="container">
    <span class="kp-pill">%s</span>
    <span class="subtitle-gold">%s</span>
    <h1>%s</h1>
    <p class="kp-tagline">%s</p>
    <p class="kp-summary">%s</p>
    <div class="kp-cta">%s</div>
    <div class="kp-count" id="kp-count" data-deadline="%s" aria-live="off"><span class="kp-count-label">%s</span><div class="kp-count-grid"><div><b data-u="d">0</b><small>Hari</small></div><div><b data-u="h">0</b><small>Jam</small></div><div><b data-u="m">0</b><small>Menit</small></div><div><b data-u="s">0</b><small>Detik</small></div></div></div>
    <ul class="kp-facts">%s</ul>
  </div>
</section>''' % (e(cfg['status']), e(cfg['kicker']), e(cfg['title']), e(cfg['tagline']), e(cfg['summary']), ctas, e(cfg['deadline']), e(cfg['deadline_label']), facts))
    el = ''.join('<article class="kp-card"><h3>%s</h3><p>%s</p></article>' % (e(a), e(b)) for a, b in cfg['eligibility'])
    rules = ''.join('<li>%s</li>' % e(r) for r in cfg['rules'])
    sub = ''.join('<li>%s</li>' % e(s) for s in cfg['subthemes'])
    sec.append('<section class="kp-sec" id="peserta"><div class="container"><h2>Siapa yang Bisa Ikut</h2><div class="kp-grid3">%s</div><ul class="kp-list">%s</ul><h3 class="kp-sub">Sub-tema</h3><ul class="kp-chips">%s</ul></div></section>' % (el, rules, sub))
    tl = ''.join('<li><span class="kp-step">%d</span><div><strong>%s</strong><small>%s</small></div></li>' % (i + 1, e(a), e(b)) for i, (a, b) in enumerate(cfg['timeline']))
    sec.append('<section class="kp-sec" id="jadwal"><div class="container"><h2>Jadwal Penting</h2><ol class="kp-timeline">%s</ol></div></section>' % tl)
    head = ''.join('<th scope="col">%s</th>' % e(h) for h in cfg['fees_head'])
    rows = ''.join('<tr>%s</tr>' % ''.join(('<th scope="row">%s</th>' if i == 0 else '<td>%s</td>') % e(c) for i, c in enumerate(r)) for r in cfg['fees'])
    sec.append('<section class="kp-sec" id="biaya"><div class="container"><h2>Biaya Pendaftaran</h2><div class="kp-table-wrap"><table class="kp-table"><thead><tr>%s</tr></thead><tbody>%s</tbody></table></div><p class="kp-note">%s</p></div></section>' % (head, rows, e(cfg['fees_note'])))
    aw = ''.join('<article class="kp-card kp-award"><h3>%s</h3><p>%s</p></article>' % (e(a), e(b)) for a, b in cfg['awards'])
    ben = ''.join('<li>%s</li>' % e(b) for b in cfg['benefits'])
    sec.append('<section class="kp-sec" id="hadiah"><div class="container"><h2>Penghargaan dan Manfaat</h2><div class="kp-grid2">%s</div><h3 class="kp-sub">%s</h3><ul class="kp-check">%s</ul></div></section>' % (aw, e(cfg['benefits_title']), ben))
    rub = ''.join('<li><div class="kp-bar-row"><span>%s</span><b>%d%%</b></div><div class="kp-bar"><i style="width:%d%%"></i></div></li>' % (e(a), b, b) for a, b in cfg['rubric'])
    sec.append('<section class="kp-sec" id="penilaian"><div class="container"><h2>Rubrik Penilaian</h2><ul class="kp-rubric">%s</ul></div></section>' % rub)
    faq = ''.join('<details class="faq-item"><summary>%s</summary><div class="faq-a"><p>%s</p></div></details>' % (e(q), e(a)) for q, a in cfg['faq'])
    ld = json.dumps({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in cfg['faq']]}, ensure_ascii=False)
    sec.append('<section class="kp-sec" id="faq"><div class="container"><h2>Pertanyaan Umum</h2><div class="faq-list">%s</div><p class="kp-note">%s</p><div class="kp-cta kp-cta-end">%s</div></div></section>' % (faq, e(cfg['transparency']), ctas))
    banner = '' if pub else '<div class="kp-draft" role="note">Draf internal, belum dipublikasikan. %s</div>' % e(cfg.get('draft_note', ''))
    anchors = ''.join('<a href="#%s">%s</a>' % (a, t) for a, t in nav_items)
    robots = '' if pub else '    <meta name="robots" content="noindex, nofollow">\n'
    return '''<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <base href="/">
    <title>%(short)s | Pusbisnas</title>
    <meta name="description" content="%(desc)s">
%(robots)s    <link rel="canonical" href="%(url)s">
    <meta property="og:type" content="website">
    <meta property="og:url" content="%(url)s">
    <meta property="og:title" content="%(title)s">
    <meta property="og:description" content="%(desc)s">
    <meta property="og:image" content="https://www.pusbisnas.com/assets/%(og)s">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="theme-color" content="#0B1121">
    <link rel="icon" type="image/png" href="assets/favicon.png">
    <link rel="stylesheet" href="css/style.css">
    <link rel="stylesheet" href="css/home-extras.css">
    <link rel="stylesheet" href="css/pages.css">
    <link rel="stylesheet" href="css/kompetisi.css">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,700;0,900;1,500&family=Poppins:wght@300;400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/nav.css">
<script type="application/ld+json">%(ld)s</script>
</head>
<body class="luxury-dark">

<!-- NAV:START -->
<!-- NAV:END -->

<main id="main">
%(banner)s<nav class="kp-anchors" aria-label="Bagian halaman"><div class="container">%(anchors)s</div></nav>
%(body)s
</main>
<script src="/js/kompetisi.js" defer></script>
</body>
</html>
''' % dict(short=e(cfg['short']), title=e(cfg['title']), desc=e(cfg['summary']), og=cfg.get('og_image', 'og-pusbisnas.jpg'), url=url, robots=robots, ld=ld, banner=banner, anchors=anchors, body='\n'.join(sec))

def main():
    name = sys.argv[1]
    cfg = json.loads((ROOT / 'tools' / 'competitions' / (name + '.json')).read_text(encoding='utf-8'))
    out = ROOT / cfg['slug'] / 'index.html'
    out.parent.mkdir(exist_ok=True)
    old = out.read_text(encoding='utf-8') if out.exists() else ''
    out.write_text(build(cfg), encoding='utf-8')
    print('ok', out.relative_to(ROOT), '(published)' if cfg.get('published') else '(DRAF, noindex)')

main()
