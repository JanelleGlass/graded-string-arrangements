"""Build the song pages and the home-page song list.

Run from anywhere:  python3 tools/build_site.py

Reads
  reader/reader.html           the master reader (also the private Claude preview, with the conductor)
  songs.json                   one entry per song, in the order they appear on the home page
  songs/<slug>/<slug>.xml      each song's score (copied in from the Music Arrangements folder)

Writes
  songs/<slug>/index.html      the reader for that song
  index.html                   only the tabs and song sections (a heading and its cards) between
                               <!-- songs:start --> and <!-- songs:end -->, and the app script between
                               <!-- app:start --> and <!-- app:end -->
  sw.js                        the offline copy (from tools/sw_template.js): the files every device keeps after
                               one visit, and each song's files (saved on a device once the song is opened there),
                               each with a fingerprint, so a change reaches copies already on phones
  sight-reading/index.html     the sight-reading page (unlisted): the reader with music made by
                               sight-reading/generator.js for the book pages in sight-reading/pages.json
  drone/index.html             the Drone page (unlisted), from tools/drone_template.html: drone/drone.js makes the
                               sound, drone/page.js is the page

The app layer (offline copy, install button, iPhone sound) lives in app/app.js and sw.js, apart from
the reader. The home-screen app file is manifest.webmanifest, with its icons in assets/.

Key, time signature, bar count and the written tempo are read from the score (a key whose <mode> is a church mode
is named for it, "A Dorian"; key, time and
bars can be given in songs.json too; if one disagrees with the score, the build stops so a bad
scan or a stale entry gets noticed). The build also stops if the score's parts aren't one of the
layouts the reader knows, in BUILD-SPEC order, and says which one it read:
  levels and voices, 40 parts: level by level; Melody, Inner, Bass Line in each; then violin-viola-cello-bass
  the same 40 then a Countermelody on violin and viola (42 parts), and/or a Concert part on each (42 or 44 parts)
  any of those 40, 42 or 44 then a part named "Piano" (41 to 45 parts; Silent Night, 2026-11-02): the hymn on two
    staves; its page also loads the piano sound (assets/soundfont/piano-generaluser-sf2.b64.txt, tools/sf2_subset.py)
  levels and voices with no cello or bass Inner, 34 parts (built 2026-10-16): the same, Inner on violin and viola
  six tiers, 24 parts (songs built before 2026-10-16): level by level, violin-viola-cello-bass in each
  one line, 1 to 4 parts (a piece with no levels, such as Twinkle Harmony): the same line's name on each of its
    instruments, in violin-viola-cello-bass order ("Viola — Harmony", "Cello — Harmony")
  a duet, 2 parts: "<instrument> — Part 1" then "<instrument> — Part 2" ("Violin — Part 1", "Viola — Part 2"), the
    layout of the sight-reading page's duets (made in the browser, sight-reading/generator.js), for a song too

songs.json fields
  slug        folder and file name, lowercase-with-dashes ("holy-holy-holy")
  title       shown on the page and the home card
  section     the heading the card sits under on the home page: one of SECTIONS below, which also sets their
              order (Janelle, 2026-11-02); within a section, cards keep their songs.json order
  category    small label on the home card ("Beginner"), or "" for none; left empty where it would only
              repeat the section heading ("Christmas" under Christmas)
  collection  small label in the song's About box ("Christmas Collection")
  source      one line on where the tune comes from ("Traditional English carol")
  pdf_url     Payhip (or other) link for the printable parts; "" = no Buy button
  key, time, bars   optional overrides; normally left out

unlisted.json (Janelle, 2026-12-19: "in an obscure location", then "at the bottom of the page under one button"):
songs kept out of the song list: the same fields as songs.json but no section. Their cards sit behind one button at the
bottom of the home page (UNLISTED_BUTTON), above the footer; each page has a noindex line for search engines, and is in
the offline copy like the others, since the home page links to it. part_notes (optional, a duet or trio): the Parts panel's
line for each part, in place of the sight-reading page's. The file itself isn't served (.vercelignore).
"""
import difflib, hashlib, html, json, re, sys
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
READER = ROOT / 'reader' / 'reader.html'
SW_TEMPLATE = ROOT / 'tools' / 'sw_template.js'
MANIFEST = ROOT / 'manifest.webmanifest'
FONT = 'assets/font/Bravura.woff2'
SOUNDFONT = 'assets/soundfont/strings-generaluser-sf2.b64.txt'
PIANO_SOUNDFONT = 'assets/soundfont/piano-generaluser-sf2.b64.txt'  # loaded only by a page with a Piano part
ALPHATAB = 'https://cdn.jsdelivr.net/npm/@coderline/alphatab@1.8.4/dist/alphaTab.min.js'
# Kept offline besides the pages, scores, font, sounds and reader: the small files the pages ask for.
APP_FILES = ['app/app.js', 'app/together.js', 'manifest.webmanifest', 'assets/icon.svg', 'assets/apple-touch-icon.png',
             'assets/icon-192.png', 'assets/icon-512.png', 'assets/icon-maskable-512.png']
# The home page's sections, in page order. A section with no songs is left off the page.
SECTIONS = ['Christmas', 'Hymns', 'Solos', 'Other', 'Kids Show']

# The reader is written for The First Noel (that is what the Claude preview plays).
# These are the song-specific strings in it; each must appear exactly the stated number of times.
TEMPLATE = {
    'title': 'The First Noel',
    'collection': 'Christmas Collection',
    'source': 'Traditional English carol',
    'key': 'D major', 'time': '3/4', 'bars': '25 bars',
    'lede': 'Six levels for violin, viola, cello and bass.',  # About box; a song in levels and voices says what it has instead
    'score': 'scores/the-first-noel.xml',
    'storage': 'first-noel-reader',
    'tempo': 'const BASE_TEMPO = 100; // Andante, from bar 1 of the score',
    'tempo_percent': 'const TEMPO_PERCENT = false;',
}

MAJOR = {-7: 'C-flat', -6: 'G-flat', -5: 'D-flat', -4: 'A-flat', -3: 'E-flat', -2: 'B-flat', -1: 'F',
         0: 'C', 1: 'G', 2: 'D', 3: 'A', 4: 'E', 5: 'B', 6: 'F-sharp', 7: 'C-sharp'}
MINOR = {-7: 'A-flat', -6: 'E-flat', -5: 'B-flat', -4: 'F', -3: 'C', -2: 'G', -1: 'D',
         0: 'A', 1: 'E', 2: 'B', 3: 'F-sharp', 4: 'C-sharp', 5: 'G-sharp', 6: 'D-sharp', 7: 'A-sharp'}
# A score whose key names a church mode (<mode>dorian</mode>) is named for it: the mode's tonic is the major key's tonic
# moved this many fifths (one sharp in Dorian is A Dorian, not G major).  Major and minor are named as before.
MODE_STEP = {'dorian': 2, 'phrygian': 4, 'lydian': -1, 'mixolydian': 1, 'locrian': 5}

HEAD = '''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<meta name="theme-color" content="#E6EAE8" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0F1513" media="(prefers-color-scheme: dark)">
<link rel="icon" href="../../assets/icon.svg" type="image/svg+xml">
<link rel="manifest" href="../../manifest.webmanifest">
<link rel="apple-touch-icon" href="../../assets/apple-touch-icon.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Graded Strings">
<style>body{margin:0;padding:0}img{max-width:100%}[hidden]:not([hidden=until-found i]){display:none!important}</style>
'''


def fail(msg):
    sys.exit(f'build_site: {msg}')


def fingerprint(data):
    """A short fingerprint of a file's contents: it changes whenever the file does."""
    if isinstance(data, Path):
        data = data.read_bytes()
    elif isinstance(data, str):
        data = data.encode('utf-8')
    return hashlib.sha256(data).hexdigest()[:10]


def offline_song(s, page, score_rev, piano_rev=None):
    """A song's entry in the offline copy (SONGS in sw.js): its page and score, and the piano sound for a song with a
    Piano part. A device saves them when the song is opened there (Janelle, 2026-12-20: once the whole site passed about
    50 MB, keep only the songs a student has opened)."""
    slug = s['slug']
    files = {f'songs/{slug}/': fingerprint(page), f'songs/{slug}/{slug}.xml?v={score_rev}': score_rev}
    if piano_rev:
        files[f'{PIANO_SOUNDFONT}?v={piano_rev}'] = piano_rev
    return {'title': s['title'], 'page': f'songs/{slug}/', 'files': files}


def app_script(up, app_rev, together_rev=None):
    """The tag that starts the app layer (offline copy, iPhone sound). up: the way to the site root.
    together_rev: also Play together on the website (app/together.js), on song pages and the home page."""
    tags = f'<script src="{up}app/app.js?v={app_rev}"></script>\n'
    if together_rev:
        tags += f'<script src="{up}app/together.js?v={together_rev}"></script>\n'
    return tags


def read_score(path):
    """Key, time signature and bar count as the reader's About box shows them.

    A score that changes key or time partway through lists each one once, in the order it first
    appears ("E minor, A minor"; "4/4, 6/8, 3/4")."""
    root = ET.parse(path).getroot()
    part = root.find('part')
    if part is None:
        fail(f'{path} has no parts')
    measures = part.findall('measure')
    first = measures[0]
    if first.findtext('attributes/key/fifths') is None or first.findtext('attributes/time/beats') is None:
        fail(f'{path}: no key or time signature in the first bar')
    keys, times, mode = [], [], 'major'
    for m in measures:
        fifths = m.findtext('attributes/key/fifths')
        if fifths is not None:
            mode = (m.findtext('attributes/key/mode') or mode).strip()
            f = int(fifths)
            if mode in MODE_STEP and -7 <= f + MODE_STEP[mode] <= 7:      # a church mode: Drunken Sailor's A Dorian
                k = f"{MAJOR[f + MODE_STEP[mode]]} {mode.capitalize()}"
            else:
                names = MINOR if mode == 'minor' else MAJOR
                k = f"{names[f]} {'minor' if mode == 'minor' else 'major'}"
            if k not in keys:
                keys.append(k)
        beats = m.findtext('attributes/time/beats')
        if beats is not None:
            t = f"{beats}/{m.findtext('attributes/time/beat-type')}"
            if t not in times:
                times.append(t)
    key = ', '.join(keys)
    # Written tempo (quarter notes per minute) from the first tempo mark; alphaTab plays 120 when there is none.
    marks = [round(float(x.get('tempo'))) for x in part.iter('sound') if x.get('tempo')]
    tempo = marks[0] if marks else 120
    names_found = [sp.findtext('part-name') or '' for sp in root.find('part-list').findall('score-part')]
    return {'key': key, 'time': ', '.join(times), 'bars': len(measures), 'tempo': tempo,
            'tempo_marked': bool(marks), 'tempos': marks, 'parts': len(root.findall('part')),
            'part_names': names_found}


# The reader picks parts by position, so a score's parts must be in one of its layouts (BUILD-SPEC section 3),
# each part named "<instrument> — <level or level and voice>". A score built to BUILD-SPEC comes out this way.
INSTRUMENTS = ['Violin', 'Viola', 'Cello', 'Bass']
TIERS = ['Open Strings', 'Easy', 'Melody', 'Harmony', 'Advanced Melody', 'Obbligato']


def voices(inner):
    """Open Strings, then each level's Melody, Inner and Bass Line, with Inner on the instruments given."""
    out = [(inst, 'Open Strings') for inst in INSTRUMENTS]
    for level in ['Easy ', '', 'Advanced ']:  # the Intermediate level has no word in the part names
        out += [(inst, level + 'Melody') for inst in INSTRUMENTS]
        out += [(inst, level + 'Inner') for inst in inner]
        out += [(inst, level + 'Bass Line') for inst in INSTRUMENTS]
    return out


THREE_LEVELS = 'three levels and voices'
LAYOUTS = {
    'six tiers': [(inst, tier) for tier in TIERS for inst in INSTRUMENTS],  # 24 parts, songs built before 2026-10-16
    'levels and voices, no cello or bass Inner': voices(INSTRUMENTS[:2]),  # 34 parts, built 2026-10-16
    'levels and voices': voices(INSTRUMENTS),  # 40 parts, from 2026-10-17
    # the 40, then parts for the strongest players on violin and viola (BUILD-SPEC section 3), from 2026-10-18
    'levels and voices, with countermelody': voices(INSTRUMENTS) + [(i, 'Countermelody') for i in INSTRUMENTS[:2]],  # 42
    'levels and voices, with concert': voices(INSTRUMENTS) + [(i, 'Concert') for i in INSTRUMENTS[:2]],  # 42 parts
    'levels and voices, with countermelody and concert':
        voices(INSTRUMENTS) + [(i, v) for v in ('Countermelody', 'Concert') for i in INSTRUMENTS[:2]],  # 44 parts
    THREE_LEVELS: voices(INSTRUMENTS)[:28],  # 28 parts, the kids' show: Levels 1 to 3 (Janelle, 2026-12-22)
}
EXTRAS = {'levels and voices, with countermelody': ', plus a countermelody for violin and viola',
          'levels and voices, with concert': ', plus a concert part for violin and viola',
          'levels and voices, with countermelody and concert': ', plus a countermelody and a concert part for violin and viola'}
PART_NAME = re.compile(r'(Violin|Viola|Cello|Bass)\s*[—–-]\s*(.*?)(?:\s*\(pizz\.\))?$')


def and_list(words):
    return ' and '.join([', '.join(words[:-1]), words[-1]] if len(words) > 1 else words)


def one_line(names):
    """A piece with no levels: one line, named the same on each of its instruments, in violin-viola-cello-bass order.
    The layout's name says who plays it ("one line for viola and cello"); None if the parts aren't like that."""
    found = [PART_NAME.match(n.strip()) for n in names]
    if not found or not all(found) or len({m.group(2) for m in found}) != 1 or not found[0].group(2):
        return None
    insts = [INSTRUMENTS.index(m.group(1)) for m in found]
    if insts != sorted(set(insts)):
        return None
    return 'one line for ' + and_list([INSTRUMENTS[i].lower() for i in insts])


def duet(names):
    """A duet: "<instrument> — Part 1" then "<instrument> — Part 2" (the sight-reading page's duets), or a trio with a
    "Part 3" the same way (a viola solo with two cello parts; Janelle, 2026-12-19). The layout's name says who plays it
    ("a duet for violin and viola", "a trio for viola and two cellos"); None if the parts aren't like that."""
    found = [PART_NAME.match(n.strip()) for n in names]
    if not 2 <= len(found) <= 3 or not all(found) or [m.group(2) for m in found] != [f'Part {k + 1}' for k in range(len(found))]:
        return None
    insts = [m.group(1).lower() for m in found]
    who = [i if insts.count(i) == 1 else f"{['', '', 'two', 'three'][insts.count(i)]} {i}s" for i in dict.fromkeys(insts)]
    return ('a duet for ' if len(found) == 2 else 'a trio for ') + and_list(who)


PIANO = ', and piano'


LEVEL_WAS = [('Level 1', 'Open Strings'), ('Level 2 ', 'Easy '), ('Level 3 ', ''), ('Level 4 ', 'Advanced ')]


def old_level_name(name):
    """A part named with Levels 1-4 (BUILD-SPEC section 3, Janelle 2026-12-15) under its name before: "Cello — Level 2
    Bass Line" is "Cello — Easy Bass Line", "Viola — Level 3 Inner" is "Viola — Inner". The parts are in the same
    order either way, so the reader's layouts match both (it shows the new names)."""
    inst, dash, tier = name.partition(' — ')
    for new, was in LEVEL_WAS:
        if dash and tier.startswith(new):
            return inst + dash + was + tier[len(new):]
    return name


def part_layout(slug, names):
    """Which of the reader's layouts the score's parts are in. Stops the build if they're in none.
    A part named "Piano" may come last, after 40, 42 or 44 parts in levels and voices (", and piano")."""
    names = [old_level_name(n) for n in names]
    if len(names) > 1 and names[-1].strip() == 'Piano':
        base = part_layout(slug, names[:-1])
        if not base.startswith('levels and voices') or base == 'levels and voices, no cello or bass Inner':
            fail(f'{slug}: a Piano part goes after 40, 42 or 44 parts in levels and voices; the parts before it are {base}')
        return base + PIANO

    def wrong(want):
        for i, (name, (inst, label)) in enumerate(zip(names, want)):
            m = PART_NAME.match(name.strip())
            if not m or m.groups() != (inst, label):
                return i, name, inst, label
    same_size = [(layout, want) for layout, want in LAYOUTS.items() if len(names) == len(want)]
    if not same_size:
        if one_line(names):
            return one_line(names)
        if duet(names):
            return duet(names)
        fail(f'{slug}: {len(names)} parts; the reader needs 44 (levels and voices with a countermelody and a concert '
             'part), 42 (with a countermelody, or with a concert part), 40 (levels and voices), 28 (Levels 1 to 3), 34 (levels and voices '
             'with no cello or bass Inner, built 2026-10-16), 24 (six tiers, built before 2026-10-16), or one line on '
             'up to four instruments, each part named "<instrument> — <the line\'s name>" in violin-viola-cello-bass '
             'order, or a duet ("<instrument> — Part 1", "<instrument> — Part 2", and "— Part 3" for a trio) '
             f'(found: {", ".join(repr(n) for n in names)})')
    for layout, want in same_size:
        if not wrong(want):
            return layout
    # Report against the layout the score follows furthest (a Concert-only score against the Concert layout); on a tie,
    # the one more of whose names the score has right, then the one whose expected name is closest to the name found
    # ("Concrt" is a Concert part, not a Countermelody).
    def fit(lw):
        i, name, inst, label = wrong(lw[1])
        right = sum(bool(m) and m.groups() == w for m, w in zip((PART_NAME.match(n.strip()) for n in names), lw[1]))
        return i, right, difflib.SequenceMatcher(None, name.lower(), f'{inst} — {label}'.lower()).ratio()
    layout, want = max(same_size, key=fit)
    i, name, inst, label = wrong(want)
    fail(f'{slug}: part {i + 1} is named {name!r}; the reader expects {inst} — {label} there '
         f'({len(want)} parts: {layout})')


def replace(text, old, new, count=1):
    n = text.count(old)
    if n != count:
        fail(f'reader.html: expected {count} of {old!r}, found {n}. '
             'The reader changed; update TEMPLATE / the replacements in tools/build_site.py.')
    return text.replace(old, new)


def song_page(reader, song, facts, app, revs):
    e = html.escape
    cut = reader.index('</style>') + len('</style>')
    head, body = reader[:cut], reader[cut:]
    t = TEMPLATE
    head = replace(head, f"<title>{t['title']}</title>", f"<title>{e(song['title'])}</title>")
    # A piece with no levels says who plays it instead ("one line for viola and cello").
    one = facts['layout'].removeprefix('one line ') if facts['layout'].startswith('one line ') else None
    pair = facts['layout'] if facts['layout'].startswith(('a duet ', 'a trio ')) else None
    levels = ('as ' + pair) if pair else one or ('in six levels' if facts['layout'] == 'six tiers' else 'in three levels' if facts['layout'] == THREE_LEVELS else 'in four levels') + ' for violin, viola, cello and bass'
    head = replace(head, f"play along with {t['title']} in six levels for violin, viola, cello and bass",
                   f"play along with {e(song['title'])} {levels}")

    b = body
    piano = facts['layout'].endswith(PIANO)
    extras = EXTRAS.get(facts['layout'].removesuffix(PIANO), '')
    if piano:
        extras += ', and a piano part' if extras else ', plus a piano part'
    b = replace(b, t['lede'], t['lede'] if facts['layout'] == 'six tiers' else f'One line, {one}.' if one else
                f'{pair[0].upper()}{pair[1:]}, in {"three" if pair.startswith("a trio") else "two"} parts.' if pair else
                ('Three' if facts['layout'] == THREE_LEVELS else 'Four') + ' levels for violin, viola, cello and bass, each with a melody, an inner part and a bass line'
                + extras + '.')
    b = replace(b, f">{t['title']}<span class=\"info-i\"", f">{e(song['title'])}<span class=\"info-i\"")
    b = replace(b, f"<p class=\"info-title\">{t['title']}</p>", f"<p class=\"info-title\">{e(song['title'])}</p>")
    b = replace(b, f"<p class=\"eyebrow\">{t['collection']}</p>", f"<p class=\"eyebrow\">{e(song.get('collection', ''))}</p>")
    b = replace(b, f"<p class=\"info-src\">{t['source']}</p>", f"<p class=\"info-src\">{e(song.get('source', ''))}</p>")
    b = replace(b, f"<dt>Key</dt><dd>{t['key']}</dd>", f"<dt>Key</dt><dd>{e(facts['key'])}</dd>")
    b = replace(b, f"<dt>Time</dt><dd>{t['time']}</dd>", f"<dt>Time</dt><dd>{e(facts['time'])}</dd>")
    b = replace(b, f"<dt>Length</dt><dd>{t['bars']}</dd>", f"<dt>Length</dt><dd>{facts['bars']} bars</dd>")
    slug = song['slug']
    b = replace(b, t['tempo'], f"const BASE_TEMPO = {facts['tempo']}; // written tempo, from bar 1 of the score")
    # A score that changes tempo: the tempo control reads as a percentage of the written tempos.
    b = replace(b, t['tempo_percent'], f"const TEMPO_PERCENT = {'true' if len(set(facts['tempos'])) > 1 else 'false'};")
    # Each file address carries its fingerprint, so a page never gets an older or newer copy than it was built with.
    b = replace(b, f"const SCORE_URL = '{t['score']}';", f"const SCORE_URL = '{slug}.xml?v={revs['score']}';")
    b = replace(b, "const FONT_URL = 'font/Bravura.woff2';", f"const FONT_URL = '../../{FONT}?v={revs['font']}';")
    b = replace(b, "const SOUNDFONT_URL = 'soundfont/strings-generaluser-sf2.b64.txt';",
                f"const SOUNDFONT_URL = '../../{SOUNDFONT}?v={revs['soundfont']}';")
    b = replace(b, "const PIANO_SOUNDFONT_URL = '';",
                f"const PIANO_SOUNDFONT_URL = '../../{PIANO_SOUNDFONT}?v={revs['piano']}';" if piano else "const PIANO_SOUNDFONT_URL = '';")
    if piano:
        b = replace(b, 'The string sounds come from the GeneralUser GS', 'The string and piano sounds come from the GeneralUser GS')
    pdf = song.get('pdf_url', '')
    if "'" in pdf or '\\' in pdf:
        fail(f"{slug}: pdf_url can't contain quotes or backslashes")
    b = replace(b, "const PDF_URL = '';", f"const PDF_URL = '{pdf}';")
    # Saved settings (instrument, level, zoom...) are kept per song.
    b = replace(b, f"'{t['storage']}'", f"'{slug}-reader'", count=2)
    # No store link yet: no Buy button at all rather than a greyed-out one.
    b = replace(b, "  else { $('buyNote').textContent = 'PDF store link coming soon. Free to read and play along here.'; }",
                "  else { $('buyPending').hidden = true; $('buyNote').textContent = 'Free to read and play along.'; }")
    # A way back to the song list.
    # A way back to the song list: the reader's "All songs" button, floating at the top left (hidden in the reader,
    # since the Claude preview has no song list).
    b = replace(b, '<a class="home-float" id="homeBtn" href="../../" hidden>', '<a class="home-float" id="homeBtn" href="../../">')
    return HEAD + app + head + '\n</head>\n<body>\n' + b.lstrip('\n') + '\n</body>\n</html>\n'


SIGHT = 'sight-reading'
SIGHT_FILES = ['generator.js', 'practice.js', 'practice.css', 'flash.js', 'flash.css', 'listen.js']  # served beside its pages; pages.json goes into them
FLASH_TEMPLATE = ROOT / 'tools' / 'flash_template.html'  # Flash a bar (round 3): its page, from this template
FLASH_ICON = ('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12z"/></svg>')
NEW_ICON = ('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.65 6.35A7.96 7.96 0 0 0 12 4a8 8 0 1 0 7.73 10h-2.08A6 6 0 '
            '1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg>')
DUET_ICON = ('<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="6.6" cy="17.6" rx="3.5" ry="2.6" transform="rotate(-22 6.6 17.6)"/>'
             '<rect x="8.9" y="4.5" width="1.7" height="13"/><ellipse cx="15.9" cy="14.6" rx="3.5" ry="2.6" transform="rotate(-22 15.9 14.6)"/>'
             '<rect x="18.2" y="1.5" width="1.7" height="13"/></svg>')
# The row over the music, and the Duet card it opens (round 5). Part 1 and Part 2 each choose an instrument; Part 2's
# level is a list (practice.js adds the earlier book pages to it); "I play" says which part Look ahead hides.
SIGHT_BAR = f'''  <div class="sr-bar" id="srBar" role="group" aria-label="Sight-reading">
    <select id="srPage" aria-label="Book page"></select>
    <div class="sr-inst" id="srInst" role="group" aria-label="Instrument"><button type="button" id="srViolin" aria-pressed="true">Violin</button><button type="button" id="srViola" aria-pressed="false">Viola</button></div>
    <label class="sr-num"><span class="sr-word">Exercise</span><span class="sr-short" aria-hidden="true">No.</span> <input id="srNum" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" aria-label="Exercise number"></label>
    <button class="sr-duet" id="srDuet" type="button" aria-expanded="false" aria-controls="srDuetPop" aria-pressed="false">{DUET_ICON}<span>Duet</span></button>
    <a class="sr-flash" id="srFlash" href="flash/">{FLASH_ICON}<span>Flash<span class="sr-long"> a bar</span></span></a>
    <button class="sr-new" id="srNew" type="button" disabled>{NEW_ICON}<span>New<span class="sr-long"> exercise</span></span></button>
    <div class="sr-pop" id="srDuetPop" role="dialog" aria-label="Duet" hidden>
      <div class="sr-pop-head"><b>Duet</b><button type="button" class="sr-pop-x" id="srDuetX" aria-label="Close">&times;</button></div>
      <div class="sr-inst sr-solo" role="group" aria-label="Solo or duet"><button type="button" id="srSolo" aria-pressed="true">Solo</button><button type="button" id="srDuetOn" aria-pressed="false">Duet</button></div>
      <div class="sr-pop-rows" id="srDuetRows">
        <span>Part 1</span><div class="sr-inst" role="group" aria-label="Part 1"><button type="button" id="srP1violin" aria-pressed="true">Violin</button><button type="button" id="srP1viola" aria-pressed="false">Viola</button></div>
        <span>Part 2</span><div class="sr-inst" role="group" aria-label="Part 2"><button type="button" id="srP2violin" aria-pressed="true">Violin</button><button type="button" id="srP2viola" aria-pressed="false">Viola</button></div>
        <span>Part 2 is</span><select id="srLevel" aria-label="Part 2 is"><option value="same">On this page</option><option value="open">Open strings (a beginner or a parent)</option><option value="harder">Harder (a teacher part)</option></select>
        <span>I play</span><div class="sr-inst" role="group" aria-label="I play"><button type="button" id="srMine1" aria-pressed="true">Part 1</button><button type="button" id="srMine2" aria-pressed="false">Part 2</button></div>
      </div>
      <p class="sr-pop-note">Part 1 is the exercise; Part 2 is built on its chords. The page shows the part you play, and both parts sound (Parts shows the other one too). For a partner on another device: the same page, exercise number and choices, or send the link.</p>
      <button type="button" class="sr-copy" id="srCopy">Copy the link</button>
    </div>
  </div>
'''


def read_pages():
    """The sight-reading book pages (sight-reading/pages.json): checked here for what a typo would break; the music
    rules themselves are checked by tests/sight_reading.py."""
    path = ROOT / SIGHT / 'pages.json'
    try:
        pages = json.loads(path.read_text(encoding='utf-8'))
    except ValueError as e:
        fail(f'{SIGHT}/pages.json is not valid JSON: {e}')
    if not isinstance(pages, list) or not pages:
        fail(f'{SIGHT}/pages.json: expected a list of pages')
    seen = set()
    for p in pages:
        pid = p.get('id', '')
        if not re.fullmatch(r'[a-z0-9-]+', pid or '') or pid in seen:
            fail(f'{SIGHT}/pages.json: bad or repeated id {pid!r}')
        seen.add(pid)
        for k in ('title', 'notes', 'key', 'rhythms'):
            if not p.get(k):
                fail(f'{SIGHT}/pages.json: page {pid} has no {k}')
    return pages


def flash_page(pages, app, revs):
    """Flash a bar (sight-reading round 3): a lighter page than the reader, with the same music drawing (alphaTab), the
    string colors and the fonts. A pattern flashes, hides, and the student plays it (sight-reading/flash.js)."""
    page = FLASH_TEMPLATE.read_text(encoding='utf-8')
    data = json.dumps(pages, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
    for k, v in [('PAGES', data), ('FONT_URL', f"../../{FONT}?v={revs['font']}"), ('GENERATOR', revs['generator.js']),
                 ('FLASH_CSS', revs['flash.css']), ('FLASH_JS', revs['flash.js']), ('LISTEN', revs['listen.js'])]:
        if page.count('{{' + k + '}}') != 1:
            fail(f'tools/flash_template.html: expected one {{{{{k}}}}}')
        page = page.replace('{{' + k + '}}', v)
    if page.count(ALPHATAB) != 1:
        fail(f'tools/flash_template.html no longer loads {ALPHATAB}')
    return HEAD + app + page


def sight_reading_page(reader, pages, app, revs):
    """The sight-reading page: the reader, with music made by the generator (sight-reading/generator.js) for the book
    page and exercise number in the address, and a row over the music to choose them. Unlisted: no home-page card."""
    e = html.escape
    cut = reader.index('</style>') + len('</style>')
    head, body = reader[:cut], reader[cut:]
    t = TEMPLATE
    head = replace(head, f"<title>{t['title']}</title>", '<title>Sight-reading</title>')
    head = replace(head, f"Read and play along with {t['title']} in six levels for violin, viola, cello and bass.",
                   'New music to read for each page of the sight-reading book, for violin and viola.')
    b = body
    b = replace(b, t['lede'], 'New music to read for each page of the book, as much as you like: tap New exercise for '
                'another. The exercise number brings the same music back on any device, so a class can read the same one.')
    b = replace(b, f">{t['title']}<span class=\"info-i\"", '>Sight-reading<span class="info-i"')
    b = replace(b, f"<p class=\"info-title\">{t['title']}</p>", '<p class="info-title">Sight-reading</p>')
    b = replace(b, f"<p class=\"eyebrow\">{t['collection']}</p>", '<p class="eyebrow">Sight-reading</p>')
    b = replace(b, f"<p class=\"info-src\">{t['source']}</p>", '<p class="info-src" id="srSource"></p>')
    b = replace(b, f"<dt>Key</dt><dd>{t['key']}</dd>", '<dt>Key</dt><dd id="srKey"></dd>')
    b = replace(b, f"<dt>Time</dt><dd>{t['time']}</dd>", '<dt>Time</dt><dd id="srTime"></dd>')
    b = replace(b, f"<dt>Length</dt><dd>{t['bars']}</dd>", '<dt>Length</dt><dd id="srLength"></dd>')
    # Each exercise is written at the book page's slowest tempo (practice.js says which page, before the reader starts).
    b = replace(b, t['tempo'], "const BASE_TEMPO = window.sightReading.tempo; // the book page's slowest tempo (practice.js)")
    b = replace(b, t['tempo_percent'], 'const TEMPO_PERCENT = false;')
    b = replace(b, 'const LOOK_AHEAD = false;', 'const LOOK_AHEAD = true;')  # its button in the strip
    b = replace(b, f"const SCORE_URL = '{t['score']}';", "const SCORE_URL = ''; // the music is made on the page (window.readerScore)")
    b = replace(b, "const FONT_URL = 'font/Bravura.woff2';", f"const FONT_URL = '../{FONT}?v={revs['font']}';")
    b = replace(b, "const SOUNDFONT_URL = 'soundfont/strings-generaluser-sf2.b64.txt';",
                f"const SOUNDFONT_URL = '../{SOUNDFONT}?v={revs['soundfont']}';")
    b = replace(b, f"'{t['storage']}'", f"'{SIGHT}-reader'", count=2)
    b = replace(b, "  else { $('buyNote').textContent = 'PDF store link coming soon. Free to read and play along here.'; }",
                "  else { $('buyPending').hidden = true; $('buyNote').textContent = 'Free to read and play along.'; }")
    b = replace(b, '<a class="home-float" id="homeBtn" href="../../" hidden>', '<a class="home-float" id="homeBtn" href="../">')
    b = replace(b, '  </header>\n', '  </header>\n\n' + SIGHT_BAR)
    b = replace(b, ' The bass sounds an octave below where it is written, as on a real double bass.', '')
    data = json.dumps(pages, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
    own = ('<meta name="robots" content="noindex">\n'  # unlisted until Janelle says it's ready
           f'<link rel="stylesheet" href="practice.css?v={revs["practice.css"]}">\n'
           f'<script>window.SIGHT_READING_PAGES = {data};</script>\n'
           f'<script src="generator.js?v={revs["generator.js"]}"></script>\n'
           f'<script src="practice.js?v={revs["practice.js"]}"></script>\n')
    return HEAD.replace('../../', '../') + app + own + head + '\n</head>\n<body>\n' + b.lstrip('\n') + '\n</body>\n</html>\n'


DRONE = 'drone'
DRONE_FILES = ['drone.js', 'page.js', 'drone.css']  # served beside its page with their fingerprints in the address
DRONE_TEMPLATE = ROOT / 'tools' / 'drone_template.html'
DRONE_MANIFEST = ROOT / DRONE / 'manifest.webmanifest'  # its own home-screen icon, "Drone", opening straight to it


def drone_page(app, revs):
    """The Drone page (scale studies round 1): a held note or chord in any key, round the circle of fifths, made in the
    browser (drone/drone.js). Unlisted: no home-page card, and noindex. It links its own manifest, so Add to Home
    Screen on /drone/ gives a "Drone" icon that opens straight to it."""
    page = DRONE_TEMPLATE.read_text(encoding='utf-8')
    for k, f in [('DRONE_JS', 'drone.js'), ('PAGE_JS', 'page.js'), ('DRONE_CSS', 'drone.css')]:
        if page.count('{{' + k + '}}') != 1:
            fail(f'tools/drone_template.html: expected one {{{{{k}}}}}')
        page = page.replace('{{' + k + '}}', revs[f])
    head = HEAD.replace('../../', '../')
    for old, new in [('<link rel="manifest" href="../manifest.webmanifest">', '<link rel="manifest" href="manifest.webmanifest">'),
                     ('<meta name="apple-mobile-web-app-title" content="Graded Strings">', '<meta name="apple-mobile-web-app-title" content="Drone">')]:
        if head.count(old) != 1:
            fail(f'tools/build_site.py: HEAD changed; drone_page() looks for {old!r}')
        head = head.replace(old, new)
    return head + app + page


def section_id(name):
    """A section's short name for the page address ("Hymns" -> "hymns", as in .../#hymns)."""
    return re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')


UNLISTED_BUTTON = 'Viola solos with cello'  # the one button at the bottom of the home page (unlisted.json)


def song_card(s, f, indent):
    """One song's card on the home page: its link, label, title, and a line of source, key and meter."""
    e = html.escape
    line = ' · '.join(x for x in [s.get('source', ''), f['key'], f['time']] if x)
    label = s.get('category', '')
    return (f'{indent}<a class="song" href="songs/{s["slug"]}/">\n'
            + (f'{indent}  <span class="eyebrow">{e(label)}</span>\n' if label else '') +
            f'{indent}  <h3>{e(s["title"])}</h3>\n'
            f'{indent}  <p>{e(line)}</p>\n'
            f'{indent}  <span class="go">Open and play along →</span>\n'
            f'{indent}</a>\n')


def unlisted_button(unlisted, facts):
    """The unlisted.json songs behind one button at the bottom of the home page (Janelle, 2026-12-19). A <details>,
    so it opens and closes with no script; empty when there are none."""
    if not unlisted:
        return ''
    cards = ''.join(song_card(s, facts[s['slug']], '      ') for s in unlisted)
    return ('  <details class="more">\n'
            f'    <summary>{html.escape(UNLISTED_BUTTON)}</summary>\n'
            '    <div class="songs">\n' + cards +
            '    </div>\n'
            '  </details>\n\n')


def home_sections(songs, facts):
    """The home page's song list: a row of tabs (All songs, then one for each section), then a heading for each
    section with its cards. The script at the end of index.html shows the chosen tab's section (Janelle, 2026-11-02)."""
    e = html.escape
    names = [n for n in SECTIONS if any(s['section'] == n for s in songs)]
    out = ['  <div class="tabs" role="group" aria-label="Songs to show">\n'
           '    <button type="button" data-section="all" aria-pressed="true">All songs</button>\n']
    out += [f'    <button type="button" data-section="{section_id(n)}" aria-pressed="false">{e(n)}</button>\n' for n in names]
    out.append('  </div>\n\n')
    for name in names:
        group = [s for s in songs if s['section'] == name]
        sid = section_id(name)
        out.append(f'  <section data-section="{sid}" aria-labelledby="h-{sid}">\n'
                   f'    <h2 id="h-{sid}">{e(name)}</h2>\n'
                   f'    <div class="songs">\n')
        for s in group:
            out.append(song_card(s, facts[s['slug']], '      '))
        out.append('    </div>\n'
                   '  </section>\n\n')
    return ''.join(out)


def main():
    reader = READER.read_text(encoding='utf-8')
    songs = json.loads((ROOT / 'songs.json').read_text(encoding='utf-8'))
    for need in [FONT, SOUNDFONT, 'tools/sw_template.js', *APP_FILES]:
        if not (ROOT / need).exists():
            fail(f'missing {need}')
    try:
        manifest = json.loads(MANIFEST.read_text(encoding='utf-8'))
    except ValueError as e:
        fail(f'manifest.webmanifest is not valid JSON: {e}')
    for icon in manifest.get('icons', []):
        if icon['src'] not in APP_FILES:
            fail(f"manifest.webmanifest lists {icon['src']}; add it to APP_FILES in tools/build_site.py")
    if reader.count(ALPHATAB) != 1:
        fail(f'reader.html no longer loads {ALPHATAB}; update ALPHATAB in tools/build_site.py')
    shared = {'font': fingerprint(ROOT / FONT), 'soundfont': fingerprint(ROOT / SOUNDFONT)}
    if (ROOT / PIANO_SOUNDFONT).exists():
        shared['piano'] = fingerprint(ROOT / PIANO_SOUNDFONT)
    app_rev = fingerprint(ROOT / 'app/app.js')
    together_rev = fingerprint(ROOT / 'app/together.js')
    # Kept under the addresses the pages ask for: app.js and together.js with their fingerprint (app_script), the
    # manifest and icons by name. (Until 2026-12-20 the two scripts were kept by name only, so offline no page found
    # them: no iPhone sound with the ringer off, no screen kept awake, and no greyed-out songs on the home page.)
    offline = {f: fingerprint(ROOT / f) for f in APP_FILES if f not in ('app/app.js', 'app/together.js')}
    offline[f'app/app.js?v={app_rev}'] = app_rev
    offline[f'app/together.js?v={together_rev}'] = together_rev
    offline[f"{FONT}?v={shared['font']}"] = shared['font']
    offline[f"{SOUNDFONT}?v={shared['soundfont']}"] = shared['soundfont']
    offline[ALPHATAB] = '1.8.4'
    song_files = {}  # each song's files in the offline copy, saved on a device once the song is opened there
    seen, facts = set(), {}
    for s in songs:
        slug = s.get('slug', '')
        if not slug or slug != slug.lower() or ' ' in slug or slug in seen:
            fail(f'bad or repeated slug {slug!r}')
        seen.add(slug)
        if not s.get('title'):
            fail(f'{slug}: no title')
        if s.get('section') not in SECTIONS:
            fail(f"{slug}: section {s.get('section')!r} isn't one of the home page's sections "
                 f"({', '.join(SECTIONS)}); add a new one to SECTIONS in tools/build_site.py")
        score = ROOT / 'songs' / slug / f'{slug}.xml'
        if not score.exists():
            fail(f'{slug}: score not found at {score.relative_to(ROOT)}')
        got = read_score(score)
        got['layout'] = part_layout(slug, got['part_names'])
        for k in ('key', 'time', 'bars'):
            if k in s and str(s[k]) != str(got[k]):
                fail(f'{slug}: songs.json says {k} = {s[k]!r} but the score says {got[k]!r}')
        facts[slug] = {**got, **{k: s[k] for k in ('key', 'time', 'bars') if k in s}}
        piano = got['layout'].endswith(PIANO)  # the piano sound goes in the offline copy with each song that needs it
        if piano and 'piano' not in shared:
            fail(f'{slug} has a Piano part but {PIANO_SOUNDFONT} is missing (make it with tools/sf2_subset.py)')
        score_rev = fingerprint(score)
        page = song_page(reader, s, facts[slug], app_script('../../', app_rev, together_rev), {**shared, 'score': score_rev})
        (ROOT / 'songs' / slug / 'index.html').write_text(page, encoding='utf-8', newline='\n')
        song_files[slug] = offline_song(s, page, score_rev, shared['piano'] if piano else None)
        print(f"  {slug}: {facts[slug]['key']}, {facts[slug]['time']}, {facts[slug]['bars']} bars, "
              f"quarter = {got['tempo']}, {got['parts']} parts ({got['layout']}){', Buy link' if s.get('pdf_url') else ''}")
        if not got['tempo_marked']:
            print(f'  note: {slug} has no tempo mark in the score, so it plays at quarter = 120')
        if len(set(got['tempos'])) > 1:
            print(f"  tempo changes: {' -> '.join(map(str, got['tempos']))} (tempo control shows a percentage)")

    # Unlisted songs (unlisted.json): built like the others, noindex, and behind one button at the bottom of the home page.
    unlisted = json.loads((ROOT / 'unlisted.json').read_text(encoding='utf-8')) if (ROOT / 'unlisted.json').exists() else []
    for s in unlisted:
        slug = s.get('slug', '')
        if not slug or slug != slug.lower() or ' ' in slug or slug in seen:
            fail(f'unlisted.json: bad or repeated slug {slug!r}')
        seen.add(slug)
        if not s.get('title'):
            fail(f'{slug}: no title')
        score = ROOT / 'songs' / slug / f'{slug}.xml'
        if not score.exists():
            fail(f'{slug}: score not found at {score.relative_to(ROOT)}')
        got = read_score(score)
        got['layout'] = part_layout(slug, got['part_names'])
        for k in ('key', 'time', 'bars'):
            if k in s and str(s[k]) != str(got[k]):
                fail(f'{slug}: unlisted.json says {k} = {s[k]!r} but the score says {got[k]!r}')
        got = {**got, **{k: s[k] for k in ('key', 'time', 'bars') if k in s}}
        facts[slug] = got
        score_rev = fingerprint(score)
        page = song_page(reader, s, got, app_script('../../', app_rev, together_rev), {**shared, 'score': score_rev})
        page = replace(page, '<head>', '<head>\n<meta name="robots" content="noindex">')
        if 'part_notes' in s:  # a duet's or trio's Parts-panel lines, one per part, in place of the sight-reading page's
            if len(s['part_notes']) != got['parts']:
                fail(f"{slug}: unlisted.json has {len(s['part_notes'])} part_notes for {got['parts']} parts")
            page = replace(page, "k ? 'A second part on the same chords, to play with Part 1.' : 'The exercise from the book page.'",
                           json.dumps(s['part_notes'], ensure_ascii=False) + '[k]')
        (ROOT / 'songs' / slug / 'index.html').write_text(page, encoding='utf-8', newline='\n')
        piano = got['layout'].endswith(PIANO) and 'piano' in shared
        song_files[slug] = offline_song(s, page, score_rev, shared['piano'] if piano else None)
        print(f"  {slug}: {got['key']}, {got['time']}, {got['bars']} bars, quarter = {got['tempo']}, "
              f"{got['parts']} parts ({got['layout']}), under the {UNLISTED_BUTTON!r} button")

    # Sight-reading (unlisted): its page and files, offline too.
    for f in SIGHT_FILES:
        if not (ROOT / SIGHT / f).exists():
            fail(f'missing {SIGHT}/{f}')
    pages = read_pages()
    sight_revs = {**shared, **{f: fingerprint(ROOT / SIGHT / f) for f in SIGHT_FILES}}
    page = sight_reading_page(reader, pages, app_script('../', app_rev), sight_revs)
    (ROOT / SIGHT / 'index.html').write_text(page, encoding='utf-8', newline='\n')
    offline[f'{SIGHT}/'] = fingerprint(page)
    for f in SIGHT_FILES:
        offline[f'{SIGHT}/{f}?v={sight_revs[f]}'] = sight_revs[f]
    flash = flash_page(pages, app_script('../../', app_rev), sight_revs)
    (ROOT / SIGHT / 'flash').mkdir(exist_ok=True)
    (ROOT / SIGHT / 'flash' / 'index.html').write_text(flash, encoding='utf-8', newline='\n')
    offline[f'{SIGHT}/flash/'] = fingerprint(flash)
    print(f"  {SIGHT}: {len(pages)} book page(s) ({', '.join(p['id'] for p in pages)}), unlisted")

    # The Drone (unlisted): its page, files and home-screen manifest, offline too.
    for f in [*DRONE_FILES, 'manifest.webmanifest']:
        if not (ROOT / DRONE / f).exists():
            fail(f'missing {DRONE}/{f}')
    try:
        drone_manifest = json.loads(DRONE_MANIFEST.read_text(encoding='utf-8'))
    except ValueError as e:
        fail(f'{DRONE}/manifest.webmanifest is not valid JSON: {e}')
    for icon in drone_manifest.get('icons', []):
        src = icon['src'].removeprefix('../')
        if src not in APP_FILES:
            fail(f"{DRONE}/manifest.webmanifest lists {icon['src']}; it should be one of the site's icons in APP_FILES")
    drone_revs = {f: fingerprint(ROOT / DRONE / f) for f in DRONE_FILES}
    page = drone_page(app_script('../', app_rev), drone_revs)
    (ROOT / DRONE / 'index.html').write_text(page, encoding='utf-8', newline='\n')
    offline[f'{DRONE}/'] = fingerprint(page)
    for f in DRONE_FILES:
        offline[f'{DRONE}/{f}?v={drone_revs[f]}'] = drone_revs[f]
    offline[f'{DRONE}/manifest.webmanifest'] = fingerprint(DRONE_MANIFEST)
    print(f'  {DRONE}: the Drone page, unlisted')

    home = (ROOT / 'index.html').read_text(encoding='utf-8')
    a, z = '<!-- songs:start', '  <!-- songs:end -->'
    if home.count(a) != 1 or home.count(z) != 1:
        fail('index.html: song list markers missing')
    i = home.index('\n', home.index(a)) + 1
    j = home.index(z)
    home = home[:i] + home_sections(songs, facts) + home[j:]
    a, z = '<!-- unlisted:start', '  <!-- unlisted:end -->'
    if home.count(a) != 1 or home.count(z) != 1:
        fail('index.html: unlisted button markers missing')
    i = home.index('\n', home.index(a)) + 1
    j = home.index(z)
    home = home[:i] + unlisted_button(unlisted, facts) + home[j:]
    a, z = '<!-- app:start', '<!-- app:end -->'
    if home.count(a) != 1 or home.count(z) != 1:
        fail('index.html: app script markers missing from <head>')
    i = home.index('\n', home.index(a)) + 1
    j = home.index(z)
    home = home[:i] + app_script('', app_rev, together_rev) + home[j:]  # Follow on the home page too
    (ROOT / 'index.html').write_text(home, encoding='utf-8', newline='\n')
    offline['./'] = fingerprint(home)

    # The offline copy: the files every device keeps after one visit (FILES), each song's files, saved on a device once
    # the song is opened there (SONGS), each with its fingerprint, and the Google Fonts lettering the pages use.
    fonts = sorted(set(re.findall(r'href="(https://fonts\.googleapis\.com/css2\?[^"]+)"', reader + home)))
    files = dict(sorted(offline.items()))
    in_songs = {f for x in song_files.values() for f in x['files']}
    if in_songs & set(files):
        fail(f'the offline copy has {sorted(in_songs & set(files))} both on every device and with a song')
    sw = SW_TEMPLATE.read_text(encoding='utf-8')
    version = fingerprint(sw + json.dumps(files) + json.dumps(song_files) + json.dumps(fonts))
    sw = sw.replace('// sw.js is written by tools/build_site.py from tools/sw_template.js: edit the template, never sw.js.',
                    '// Written by tools/build_site.py from tools/sw_template.js. Do not edit by hand.')
    for old, new in [('__VERSION__', version), ('__FILES__', json.dumps(files)), ('__SONGS__', json.dumps(song_files)),
                     ('__FONT_CSS__', json.dumps(fonts))]:
        if sw.count(old) != 1:
            fail(f'tools/sw_template.js: expected one {old}')
        sw = sw.replace(old, new)
    (ROOT / 'sw.js').write_text(sw, encoding='utf-8', newline='\n')

    def size(f):  # a file's size on disk; a folder address (a page) is its index.html
        path = f.split('?')[0]
        return (ROOT / (path + 'index.html' if path.endswith('/') else path)).stat().st_size

    every = sum(size(f) for f in files if not f.startswith('http'))
    each = [sum(size(f) for f in x['files']) for x in song_files.values()]
    print(f'built {len(songs)} song page(s) and the home page list')
    print(f'offline copy {version}: {every / 1e6:.1f} MB on every device after one visit (plus the music reader); '
          f'each song {min(each) / 1e6:.1f} to {max(each) / 1e6:.1f} MB more once opened there '
          f'({sum(size(f) for f in in_songs) / 1e6:.1f} MB for all {len(song_files)})')


if __name__ == '__main__':
    main()
