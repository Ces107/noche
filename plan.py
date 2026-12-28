"""python plan.py <enciende folder> <jobs> [slug,slug,...]: the list of villages from the pages of cesio.es/enciende, shared out in <jobs> parts by province. Writes parts/<n>.json and prints the matrix for GitHub"""
import collections, json, pathlib, re, sys
S = pathlib.Path(sys.argv[1]); N = int(sys.argv[2]); only = {x for x in (sys.argv[3] if len(sys.argv) > 3 else '').split(',') if x}; by = collections.defaultdict(list)
for f in sorted(S.glob('*/index.html')):
    m = re.search(r'<script>T=(\[.*?\])</script>', f.read_text(encoding='utf8'))
    if m:
        t = json.loads(m[1].replace('<\\/', '</'))
        if not only or f.parent.name in only: by[t[0][:2]].append([t[0], f.parent.name, t[1]])
parts = [[] for _ in range(min(N, len(by)))]
for p in sorted(by, key=lambda p: -len(by[p])): min(parts, key=len).extend(by[p])
o = pathlib.Path('parts'); o.mkdir(exist_ok=True); [(o / f'{i}.json').write_text(json.dumps(p, ensure_ascii=False), encoding='utf8') for i, p in enumerate(parts)]
print(json.dumps([{'part': i, 'dirs': ' '.join(sorted({'pack/' + t[0][:2] for t in p}))} for i, p in enumerate(parts)]))
