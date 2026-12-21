# Reference check of the Ripe guides. Run from ripe-skills/skills.
import re, pathlib
root = pathlib.Path('.')
SKILLS = [p.name for p in root.iterdir() if p.is_dir() and not p.name.startswith('ripe-next')]
bad = []
def slug(h):
    h = h.strip().lower()
    h = re.sub(r'[`*]', '', h)
    h = re.sub(r'[^\w\- ]', '', h)
    return h.replace(' ', '-')
anchors = {}
for md in root.rglob('*.md'):
    anchors[md.resolve()] = {slug(m.group(1)) for m in re.finditer(r'^#{1,6}\s+(.*)$', md.read_text(), re.M)}
ids = set()
for md in (root / 'ripe-audit/checklists').glob('*.md'):
    ids |= set(re.findall(r'^## ([A-Z]+-[HML]-[A-Z0-9-]+)', md.read_text(), re.M))
PATH = re.compile(r'(?:`([\w-]+)` → )?`((?:examples|files|files-root|files-local-persistence)/[\w./<>-]+)`')
TESTNAME = re.compile(r'\s*— (?:the groups? |the test |`)?"((?:[^"\\]|\\.)*)"')
for md in root.rglob('*.md'):
    skill = md.parts[0]
    if skill not in SKILLS: continue
    text = md.read_text()
    for m in re.finditer(r'\]\(([^)#\s]+\.md)(#[^)]*)?\)', text):
        t = (md.parent / m.group(1)).resolve()
        if not t.exists(): bad.append((str(md), 'link', m.group(0)))
        elif m.group(2) and m.group(2)[1:] not in anchors.get(t, set()): bad.append((str(md), 'anchor', m.group(0)))
    for m in re.finditer(r'\]\((#[^)]*)\)', text):
        if m.group(1)[1:] not in anchors[md.resolve()]: bad.append((str(md), 'anchor', m.group(0)))
    for m in re.finditer(r'`((?:STORE|FLOWS|TEST|TESTS|COMPONENT|COMP|ROUTING|ORG|CLEAN)-[HML]-[A-Z0-9-]+)`', text):
        if m.group(1) not in ids: bad.append((str(md), 'id', m.group(1)))
    for n, line in enumerate(text.split('\n'), 1):
        sticky = None
        for m in PATH.finditer(line):
            owner, pth = m.group(1), m.group(2)
            if '<' in pth: continue
            if owner is not None and owner not in SKILLS:
                bad.append((f'{md}:{n}', 'skill', owner)); continue
            sticky = owner or sticky
            target = root / (sticky or skill) / pth
            if not target.exists() and sticky is None and not (root / skill / pth.split('/')[0]).exists():
                # a skill with no folder of this kind: the path is that of the one skill that has it
                where = [s for s in SKILLS if (root / s / pth).exists()]
                if len(where) == 1: target = root / where[0] / pth
            if not target.exists():
                where = [s for s in SKILLS if (root / s / pth).exists()]
                bad.append((f'{md}:{n}', 'path' if not where else 'path-needs-skill:' + ','.join(where), pth)); continue
            if target.suffix in ('.ts', '.tsx') and '.test.' in target.name:
                t = TESTNAME.match(line[m.end():])
                src = target.read_text().replace("\\'", "'")
                rest = line[m.end():]
                # each quoted name up to the next path or the end of the sentence
                nxt = PATH.search(rest)
                seg = rest[:nxt.start()] if nxt else rest
                for q in re.finditer(r'"((?:[^"\\]|\\.)*)"', seg):
                    name = q.group(1).replace('\\"', '"')
                    if name not in src: bad.append((f'{md}:{n}', 'test', name))
for md in (root / 'ripe-audit/checklists').glob('*.md'):
    for m in re.finditer(r'\*\*Rule source:\*\* (.*)', md.read_text()):
        last = None
        for g in re.finditer(r'(?:(building-ripe-\w+|ripe-\w+)/)?([\w-]+\.md) → ((?:"[^"]*"(?:, )?)+)', m.group(1)):
            last = g.group(1) or last
            if last is None: continue
            t = (root / last / g.group(2))
            if not t.exists(): bad.append((str(md), 'src-file', g.group(0)[:80])); continue
            heads = {h.strip() for h in re.findall(r'^#{1,6}\s+(.*)$', t.read_text(), re.M)}
            for title in re.findall(r'"([^"]*)"', g.group(3)):
                if title not in heads: bad.append((str(md), 'src-title', f'{g.group(2)} → {title}'))
for b in bad: print(b)
print(len(bad), 'bad')
