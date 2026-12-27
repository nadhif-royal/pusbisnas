#!/usr/bin/env python3
"""Membuat halaman verifikasi kredensial dari satu file CSV master.

Pakai (dari folder utama repo):
    python tools/build_credentials.py ief2026 tools/private/master-ief2026.csv

CSV master adalah sumber kebenaran. Skrip mengisi kolom credential_id sekali
saja, lalu ID itu dipakai selamanya. Simpan CSV tersebut, jangan di-push.
"""
import argparse
import csv
import html
import json
import re
import secrets
import shutil
import sys
from pathlib import Path
from urllib.parse import quote, urlencode

ROOT = Path(__file__).resolve().parent.parent
ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"
FIELDS = ["credential_id", "nama_lengkap", "nama_tim", "instansi", "kategori",
          "subtema", "predikat", "persetujuan"]
ID_RE = re.compile(r"^[A-Z0-9]+-[A-Z]{2,4}-[A-Z0-9]{4,12}$")
MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli",
          "Agustus", "September", "Oktober", "November", "Desember"]


ACCENTS = {"gold": "#E5C365", "silver": "#C0C0C0", "bronze": "#CD7F32",
           "special": "#10B981", "participant": "#60A5FA",
           "platinum": "#E5E9F0", "highschool": "#6C9BFF", "appreciation": "#C4B5FD"}

# Tombol dan dialog kartu bagikan. Tombol tersembunyi sampai js/share-card.js aktif.
SHARE_UI = """<button class="btn ghost" type="button" id="share-open" hidden><svg viewBox="0 0 24 24" aria-hidden="true" class="ic-line"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="9" r="1.5"/><path d="m21 16-5-5-8 8"/></svg>Buat kartu bagikan</button>
        <dialog id="share-dialog" aria-labelledby="share-title">
          <div class="share-head"><h2 id="share-title">Kartu bagikan</h2><button class="share-x" type="button" data-close aria-label="Tutup">&times;</button></div>
          <div class="share-formats" role="group" aria-label="Format kartu"><button type="button" class="tab active" data-format="feed" aria-pressed="true">Feed 4:5</button><button type="button" class="tab" data-format="story" aria-pressed="false">Story 9:16</button></div>
          <div class="share-preview"><canvas id="share-canvas" width="1080" height="1350" aria-label="Pratinjau kartu bagikan"></canvas></div>
          <p class="share-note">Kartu dibuat di perangkat Anda. Tidak ada data yang dikirim ke server.</p>
          <div class="share-actions"><button class="btn solid" type="button" id="share-download">Unduh kartu</button><button class="btn ghost" type="button" id="share-native" hidden>Bagikan</button><button class="btn ghost" type="button" id="share-caption">Salin caption</button></div>
          <p class="share-status" id="share-status" role="status" aria-live="polite"></p>
        </dialog>"""


def fail(msg):
    sys.exit("GAGAL: " + msg)


def read_csv(path):
    text = path.read_text(encoding="utf-8-sig")
    if not text.strip():
        fail("CSV kosong.")
    header = text.splitlines()[0]
    delim = ";" if header.count(";") > header.count(",") else ","
    reader = csv.DictReader(text.splitlines(keepends=True), delimiter=delim)
    reader.fieldnames = [f.strip().lower() for f in reader.fieldnames]
    missing = [f for f in FIELDS[1:] if f not in reader.fieldnames]
    if missing:
        fail("kolom tidak ada: " + ", ".join(missing))
    rows = []
    for row in reader:
        clean = {k: (v or "").strip() for k, v in row.items() if k}
        if any(clean.values()):
            clean.setdefault("credential_id", "")
            rows.append(clean)
    extra = [f for f in reader.fieldnames if f not in FIELDS]
    return rows, FIELDS + extra, delim


def write_csv(path, rows, fields, delim):
    shutil.copy2(path, path.with_name(path.name + ".bak"))
    tmp = path.with_name(path.name + ".tmp")
    with tmp.open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fields, delimiter=delim)
        w.writeheader()
        w.writerows(rows)
    tmp.replace(path)


def published_ids(code):
    marker = f'<meta name="credential-event" content="{code}">'
    return {p.parent.name for p in (ROOT / "verify").glob("*/index.html")
            if marker in p.read_text(encoding="utf-8")}


def find_badge(code, tier):
    for ext in ("png", "webp"):
        if (ROOT / "assets" / "badges" / code / f"{tier}.{ext}").is_file():
            return f"/assets/badges/{code}/{tier}.{ext}"
    return None


def web_badge(code, tier, badge):
    """Versi ringan untuk tampilan halaman: WebP 680 px, latar luar transparan.
    File asli tetap dipakai untuk unduhan dan pratinjau LinkedIn.
    Tanpa Pillow, halaman memakai file asli (lebih berat, tapi tidak pernah usang)."""
    try:
        from PIL import Image, ImageDraw
    except ImportError:
        print(f"Catatan: Pillow belum terpasang, badge {tier} tidak diringankan (pip install pillow).")
        return badge
    im = Image.open(ROOT / badge.lstrip("/")).convert("RGBA")
    w, h = im.size
    for corner in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]:
        r, g, b, a = im.getpixel(corner)
        if a and min(r, g, b) > 235:
            ImageDraw.floodfill(im, corner, (255, 255, 255, 0), thresh=30)
    im.thumbnail((680, 680), Image.LANCZOS)
    out = ROOT / "assets" / "badges" / code / "web" / f"{tier}.webp"
    out.parent.mkdir(exist_ok=True)
    im.save(out, "WEBP", quality=86, method=6)
    return f"/assets/badges/{code}/web/{tier}.webp"


def check_rules(cfg, rows):
    """Cek kuota juara sesuai guidebook. Satu tim + satu karya = satu pemenang."""
    rules = cfg.get("rules", {})
    errors, winners, seen_rows = [], {}, set()
    for row in rows:
        team = ((row["nama_tim"] or row["nama_lengkap"]).casefold(),
                row.get("judul_karya", "").casefold())
        award, cat = row["predikat"], row["kategori"]
        dup = (row["nama_lengkap"].casefold(), team, award, cat)
        if dup in seen_rows and cfg["awards"].get(award) != "participant":
            # Sertifikat peserta yang sudah tercetak tetap punya ID masing-masing, jadi tidak dianggap kesalahan
            errors.append(f"baris ganda: {row['nama_lengkap']}, {award}")
        seen_rows.add(dup)
        slot = None
        if award in rules.get("one_team_per_category", []):
            slot = (award, cat)
        elif award in rules.get("one_team_national", []):
            slot = (award, f"{cat}")  # satu pemenang per kategori (Pelajar dan Mahasiswa dinilai terpisah)
        elif award in rules.get("one_team_per_subtema", []):
            slot = (award, f'{row["subtema"].casefold()}, {cat}')
            if "lainnya" in row["subtema"].casefold():
                errors.append(f"{row['nama_lengkap']}: sub tema Lainnya tidak bisa menerima {award}")
        elif award in rules.get("max_teams", {}):
            slot = (award, "nasional")
        if slot:
            winners.setdefault(slot, set()).add(team)
    for (award, scope), teams in winners.items():
        limit = rules.get("max_teams", {}).get(award, 1)
        if len(teams) > limit:
            names = ", ".join(sorted(t[0] for t in teams))
            errors.append(f"{award} ({scope}) diisi {len(teams)} tim, batasnya {limit}: {names}")
    for blocked in rules.get("no_overlap", []):
        first, second = blocked
        def teams_with(group):
            return {((r["nama_tim"] or r["nama_lengkap"]).casefold(), r.get("judul_karya", "").casefold())
                    for r in rows if r["predikat"] in group}
        for t in sorted(teams_with(first) & teams_with(second)):
            errors.append(f"tim '{t[0]}' merangkap {', '.join(second)} dengan juara utama atau harapan")
    return errors


def render(cfg, row, tier, badge, shown):
    e = html.escape
    cid = row["credential_id"]
    base = cfg["base_url"].rstrip("/")
    url = f"{base}/verify/{cid}/"
    award = row["predikat"]
    if award == "Best of Sub Theme":
        award = f"Best of Sub Theme: {row['subtema']}"
    if len(cfg["categories"]) > 1 and row["predikat"] in cfg.get("per_category_awards", []):
        award = f"{award} Kategori {row['kategori']}"
    cert_name = f"{award}, {cfg['label']}"
    issue = cfg["tiers"][tier].get("issue_date", cfg["issue_date"])
    if tier in cfg.get("category_issue_tiers", []):  # tanggal SK bisa berbeda per kategori (hanya tier penghargaan)
        issue = cfg.get("category_issue_dates", {}).get(row["kategori"], issue)
    year, month, day = (int(x) for x in issue.split("-"))
    params = {"startTask": "CERTIFICATION_NAME", "name": cert_name}
    if cfg.get("linkedin_organization_id"):
        params["organizationId"] = cfg["linkedin_organization_id"]
    else:
        params["organizationName"] = cfg["issuer"]
    params.update(issueYear=year, issueMonth=month, certId=cid, certUrl=url)
    linkedin = "https://www.linkedin.com/profile/add?" + urlencode(params, quote_via=quote)

    # Satu ID bisa dipegang lebih dari satu orang (kasus sertifikat susulan): pisahkan dengan " | " di CSV
    names = [n.strip() for n in row["nama_lengkap"].split("|") if n.strip()]
    names_plain = " & ".join(names)
    names_html = "<br>".join(e(n) for n in names)
    title = f"{names_plain}: {award}"
    desc = f"Kredensial resmi {cfg['label']} dari {cfg['issuer']}. ID {cid}."
    og_image = f'<meta property="og:image" content="{e(base + badge)}">' if badge else ""
    image = (f'<img class="badge-img" src="{e(shown)}" width="680" height="680" decoding="async" '
             f'fetchpriority="high" alt="Badge {e(cfg["tiers"][tier]["label"])}">'
             if badge else f'<div class="badge-fallback">{e(cfg["tiers"][tier]["label"])}</div>')
    download = (f'<a class="btn ghost" href="{e(badge)}" download="{e(cid)}{Path(badge).suffix}"><svg viewBox="0 0 24 24" aria-hidden="true" class="ic-line"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/></svg>Unduh badge</a>'
                if badge else "")
    details = [("Nama tim", row["nama_tim"]), ("Instansi", row["instansi"]),
               ("Judul karya", row.get("judul_karya", "")),
               ("Kategori", row["kategori"]), ("Sub tema", row["subtema"]),
               ("Tanggal terbit", f"{day} {MONTHS[month - 1]} {year}"),
               ("Credential ID", cid)]
    hidden = set(cfg["tiers"][tier].get("hide_fields", []))  # minimisasi data pribadi di halaman publik
    items = "".join(f"<div><dt>{e(k)}</dt><dd>{e(v)}</dd></div>" for k, v in details if v and k not in hidden)
    note_text = cfg["tiers"][tier].get("note", "")
    note = f'\n      <p class="tier-note">{e(note_text)}</p>' if note_text else ""
    robots = "" if cfg["tiers"][tier]["public_directory"] else '<meta name="robots" content="noindex">'

    tags = " ".join(cfg.get("share_hashtags", [])[:5])
    m = cfg.get("share_mentions", [])
    thanks = (" dan ".join(m) if len(m) < 3 else ", ".join(m[:-1]) + " dan " + m[-1]) if m else cfg["issuer"]
    caption = (f"Bangga menjadi bagian dari {cfg['full_name']} sebagai {award}!\n\n"
               f"Terima kasih {thanks} atas ruang belajar dan kompetisinya. "
               f"Kredensial resmi ini dapat diverifikasi di:\n{url}\n\n{tags}").strip()
    share_attrs = (f'data-share-id="{e(cid)}" data-share-name="{e(names_plain)}" '
                   f'data-share-award="{e(award)}" data-share-event="{e(cfg["label"])}" '
                   f'data-share-url="{e(url)}" data-share-badge="{e(shown or "")}" '
                   f'data-share-accent="{cfg.get("accents", {}).get(tier) or ACCENTS[tier]}" data-share-caption="{e(caption).replace(chr(10), "&#10;")}"')
    share_ui = SHARE_UI if shown else ""
    share_js = '\n<script src="/js/share-card.js" defer></script>' if shown else ""

    collab = (f", berkolaborasi dengan {e(cfg['collaborator'])}"
              if cfg.get("collaborator") else "")

    return f"""<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{e(title)}</title>
<meta name="credential-event" content="{e(cfg['code'])}">
{robots}
<meta name="description" content="{e(desc)}">
<meta property="og:type" content="website">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{e(url)}">
{og_image}
<link rel="canonical" href="{e(url)}">
<link rel="icon" type="image/png" href="/assets/favicon.png">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&family=Poppins:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/verify.css">
</head>
<body>
<header class="topbar">
  <a class="brand" href="/"><img src="/assets/logo-pusbisnas-96.webp" width="48" height="48" alt="Pusbisnas"></a>
  <a class="toplink" href="/verify/">Direktori kredensial</a>
</header>
<main class="wrap">
  <article class="credential tier-{e(tier)}" {share_attrs}>
    <div class="credential-art">{image}</div>
    <div class="credential-body">
      <p class="status">Kredensial resmi terverifikasi</p>
      <h1>{names_html}</h1>
      <p class="award">{e(award)}</p>
      <p class="event">{e(cfg['full_name'])}</p>
      <dl>{items}</dl>{note}
      <div class="actions">
        <a class="btn solid" href="{e(linkedin)}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true" class="ic-fill"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>Add to LinkedIn Profile</a>
        {download}
        <button class="btn ghost" type="button" data-copy="{e(url)}"><svg viewBox="0 0 24 24" aria-hidden="true" class="ic-line"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>Salin tautan</button>
        {share_ui}
      </div>
    </div>
  </article>
  <p class="issuer">Diterbitkan oleh {e(cfg['issuer'])} (NIB {e(cfg['nib'])}){collab}.</p>
</main>
<script src="/js/verify.js"></script>{share_js}
</body>
</html>
"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("event")
    ap.add_argument("csv_path", type=Path, nargs="?")
    ap.add_argument("--badges-only", action="store_true",
                    help="hanya buat versi ringan gambar badge")
    ap.add_argument("--allow-remove", action="store_true",
                    help="izinkan menghapus halaman yang barisnya hilang dari CSV")
    ap.add_argument("--allow-missing-badge", action="store_true")
    args = ap.parse_args()

    cfg = json.loads((ROOT / "tools" / "events" / f"{args.event}.json").read_text(encoding="utf-8"))
    code = cfg["code"]
    if args.badges_only:
        for tier in cfg["tiers"]:
            src = find_badge(code, tier)
            print(tier, "->", web_badge(code, tier, src) if src else "belum ada gambar")
        return
    if not args.csv_path:
        fail("path CSV belum diisi.")
    rows, fields, delim = read_csv(args.csv_path)
    awards = {k.lower(): (k, v) for k, v in cfg["awards"].items()}

    errors, seen = [], set()
    categories = {}
    for name, aliases in cfg["categories"].items():
        for alias in [name, *aliases]:
            categories[alias.casefold()] = name
    for n, row in enumerate(rows, start=2):
        found = awards.get(row["predikat"].lower())
        if not found:
            errors.append(f"baris {n}: predikat tidak dikenal '{row['predikat']}'")
            continue
        row["predikat"] = found[0]
        if not row["kategori"] and len(cfg["categories"]) == 1:
            row["kategori"] = next(iter(cfg["categories"]))
        if row["kategori"].casefold() not in categories:
            errors.append(f"baris {n}: kategori '{row['kategori']}' tidak dikenal "
                          f"(pilihan: {', '.join(cfg['categories'])})")
        else:
            row["kategori"] = categories[row["kategori"].casefold()]
        if not row["nama_lengkap"]:
            errors.append(f"baris {n}: nama_lengkap kosong")
        if found[0] in cfg.get("subtema_required", ["Best of Sub Theme"]) and not row["subtema"]:
            errors.append(f"baris {n}: {found[0]} wajib punya subtema")
        cid = row["credential_id"]
        if cid:
            if not ID_RE.match(cid):
                errors.append(f"baris {n}: credential_id tidak valid '{cid}'")
            if cid in seen:
                errors.append(f"baris {n}: credential_id ganda {cid}")
            seen.add(cid)
    if not errors:
        errors = check_rules(cfg, rows)
    if errors:
        fail("\n  " + "\n  ".join(errors))

    old = published_ids(code)
    lost = old - seen
    if lost and not args.allow_remove:
        fail(f"{len(lost)} halaman yang sudah terbit tidak ada di CSV (contoh: {sorted(lost)[0]}). "
             "Pakai CSV master yang sudah berisi credential_id, atau tambahkan --allow-remove.")

    consented = [r for r in rows if r["persetujuan"].lower() == "ya"]
    needed = {awards[r["predikat"].lower()][1] for r in consented}
    badges = {t: find_badge(code, t) for t in cfg["tiers"]}
    no_badge = sorted(t for t in needed if not badges[t])
    if no_badge and not args.allow_missing_badge:
        fail(f"gambar badge belum ada di assets/badges/{code}/: {', '.join(no_badge)}")

    shown = {t: web_badge(code, t, badges[t]) if badges[t] else None for t in cfg["tiers"]}
    used = seen | old
    for row in rows:
        if not row["credential_id"]:
            tier = awards[row["predikat"].lower()][1]
            while True:
                cid = "-".join([cfg["prefix"], cfg["tiers"][tier]["code"],
                                "".join(secrets.choice(ALPHABET) for _ in range(cfg.get("id_length", 6)))])
                if cid not in used:
                    break
            used.add(cid)
            row["credential_id"] = cid
    write_csv(args.csv_path, rows, fields, delim)

    for cid in old:
        shutil.rmtree(ROOT / "verify" / cid)

    directory = []
    for row in consented:
        tier = awards[row["predikat"].lower()][1]
        out = ROOT / "verify" / row["credential_id"]
        out.mkdir(parents=True, exist_ok=True)
        (out / "index.html").write_text(render(cfg, row, tier, badges[tier], shown[tier]), encoding="utf-8")
        if cfg["tiers"][tier]["public_directory"]:
            directory.append({"id": row["credential_id"], "nama": row["nama_lengkap"],
                              "tim": row["nama_tim"], "instansi": row["instansi"],
                              "kategori": row["kategori"], "subtema": row["subtema"],
                              "predikat": row["predikat"], "tier": tier})

    order = list(cfg["awards"])
    directory.sort(key=lambda d: (d["kategori"], order.index(d["predikat"]), d["nama"].lower()))
    data = ROOT / "data" / "verify"
    data.mkdir(parents=True, exist_ok=True)
    (data / f"{code}.json").write_text(json.dumps(directory, ensure_ascii=False, indent=1), encoding="utf-8")

    index = data / "events.json"
    events = json.loads(index.read_text(encoding="utf-8")) if index.exists() else []
    events = [ev for ev in events if ev["code"] != code]
    events.append({"code": code, "label": cfg["label"], "date": cfg["issue_date"],
                   "categories": list(cfg["categories"]),
                   "tiers": {k: v["label"] for k, v in cfg["tiers"].items() if v["public_directory"]}})
    events.sort(key=lambda ev: ev["date"], reverse=True)
    index.write_text(json.dumps(events, ensure_ascii=False, indent=1), encoding="utf-8")

    skipped = len(rows) - len(consented)
    print(f"Selesai: {len(consented)} halaman, {len(directory)} masuk direktori publik, "
          f"{skipped} dilewati karena persetujuan bukan 'ya'.")
    print(f"Simpan CSV master ini baik-baik: {args.csv_path}")


if __name__ == "__main__":
    main()
