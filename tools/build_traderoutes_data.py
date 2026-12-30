"""Builds data/traderoutes-geo.js for the Trade Routes page.

Reads   approved-geometry.json (this folder): provinces, Kashmir, LOC. Copied through unchanged.
        Natural Earth 1:10m countries, roads and railroads (public domain), from a folder you pass in:
        https://github.com/nvkelso/natural-earth-vector/tree/master/geojson
Writes  ../data/traderoutes-geo.js
Run     python3 build_traderoutes_data.py <folder with the ne_10m_*.geojson files>     (needs: pip install shapely)

Road and rail lines are traced through the real Natural Earth network between the towns listed in
LINES. Motorways and the N-10 are missing there and come from osm-motorways.json, and the QTTA road north of Kashgar from osm-qtta.json.
Sea routes are illustrative and are checked not to cross land. The Trans-Afghan railway, CASA-1000 and TAPI join published places (see PROJECTS).
"""
import heapq, json, math, os, sys
import shapely
from shapely.geometry import LineString, Point, box, mapping, shape
from shapely.ops import unary_union

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = sys.argv[1]
load = lambda n: json.load(open(os.path.join(SRC, n + '.geojson')))['features']

# ---------- countries ----------
TINT = {'India': 'india', 'China': 'china', 'Russia': 'russia', 'Iran': 'iran', 'Afghanistan': 'afg', 'Pakistan': 'pk',
        **dict.fromkeys(['Kazakhstan', 'Uzbekistan', 'Turkmenistan', 'Tajikistan', 'Kyrgyzstan'], 'casia')}
approved = json.load(open(os.path.join(HERE, 'approved-geometry.json')))
WORLD = box(-19, -36, 170, 81.5)
names, props, geoms = [], [], []
for f in load('ne_10m_admin_0_countries'):
    p = f['properties']
    g = shape(f['geometry'])
    if not g.is_valid:
        g = g.buffer(0)
    if p['CONTINENT'] in ('North America', 'South America', 'Antarctica') or not g.intersects(WORLD):
        continue
    names.append(p['NAME_LONG'] if p['NAME_LONG'] != 'Russian Federation' else 'Russia')
    props.append(p)
    geoms.append(g)
kz, bk = names.index('Kazakhstan'), names.index('Baikonur Cosmodrome')   # leased launch site, shown as part of Kazakhstan
geoms[kz] = geoms[kz].union(geoms[bk])
for l in (names, props, geoms):
    del l[bk]
DETAIL = box(44, 10, 98, 60)   # the area students look at closely keeps finer outlines

def simplify(tol):   # shared borders are simplified together, so neighbours never gap or overlap
    return shapely.coverage_simplify(geoms, tol)
fine, coarse = simplify(0.045), simplify(0.32)
countries, npts = [], 0
near = [g.intersects(DETAIL) for g in geoms]
for n, p, a, b, nr in zip(names, props, fine, coarse, near):
    if nr and n != 'Russia':
        g, amin = a, 0.004
    elif n == 'Russia':   # one join line well north of the detail area; both halves come from the same source
        g, amin = unary_union([a.intersection(box(-20, 30, 180, 61)), b.intersection(box(-20, 60.95, 180, 90))]), 0.15
    else:
        g, amin = b, 0.15
    g = g.intersection(WORLD)
    polys = [q for q in (g.geoms if hasattr(g, 'geoms') else [g]) if q.geom_type == 'Polygon' and q.area > amin]
    if not polys:
        continue
    out = [[[[round(x, 2 if amin > .1 else 3), round(y, 2 if amin > .1 else 3)] for x, y in r.coords] for r in [q.exterior, *[i for i in q.interiors if shapely.Polygon(i).area > .02]]] for q in polys]
    npts += sum(len(r) for q in out for r in q)
    countries.append({'name': n, 'tint': TINT.get(n, 'land'), 'at': approved['labels'].get(n) or [round(p['LABEL_X'], 2), round(p['LABEL_Y'], 2)],
                      'rank': p['LABELRANK'], 'known': n in approved['labels'], 'polys': out})
land = shapely.union_all([g for g in geoms if g.intersects(box(25, -8, 128, 45))])

# ---------- road and rail network ----------
def km(a, b):
    r = math.radians
    h = math.sin(r(b[1] - a[1]) / 2) ** 2 + math.cos(r(a[1])) * math.cos(r(b[1])) * math.sin(r(b[0] - a[0]) / 2) ** 2
    return 12742 * math.asin(math.sqrt(h))

def network(name):
    adj, own, area = {}, {}, box(58, 22, 80, 42)
    found = [shape(f['geometry']) for f in load(name) if f['geometry']]
    for n, l in enumerate(unary_union([g for g in found if g.intersects(area)]).geoms):   # the union joins lines where they cross
        c = [(round(x, 3), round(y, 3)) for x, y, *_ in l.coords]
        for a in c:
            own.setdefault(a, set()).add(n)
        for a, b in zip(c, c[1:]):
            if a != b:
                adj.setdefault(a, {})[b] = adj.setdefault(b, {})[a] = km(a, b)
    for p in [q for q in adj if len(adj[q]) == 1]:   # join a loose end to the nearest other line within 9 km (digitising gaps), at a penalty
        near = [(km(p, q), q) for q in adj if abs(p[0] - q[0]) < .1 and abs(p[1] - q[1]) < .1 and not own[p] & own[q]]
        if near and min(near)[0] < 9:
            d, q = min(near)
            adj[p][q] = adj[q][p] = d * 3
    return adj

def trace(adj, stops):
    snap = [min(adj, key=lambda q: km(q, s)) for s in stops]
    line, worst = [], max(km(a, b) for a, b in zip(snap, stops))
    for a, b in zip(snap, snap[1:]):
        dist, prev, heap = {a: 0}, {}, [(0, a)]
        while heap:
            d, u = heapq.heappop(heap)
            if u == b:
                break
            if d > dist[u]:
                continue
            for v, w in adj[u].items():
                if d + w < dist.get(v, 1e9):
                    dist[v] = d + w
                    prev[v] = u
                    heapq.heappush(heap, (d + w, v))
        seg = [b]
        while seg[-1] != a:
            seg.append(prev[seg[-1]])
        line += seg[::-1][1 if line else 0:]
    return line, worst

T = dict(Kashgar=(75.99, 39.47), Tashkurgan=(75.23, 37.77), Khunjerab=(75.42, 36.85), Gilgit=(74.31, 35.92), Chilas=(74.09, 35.42),
         Besham=(72.88, 34.94), Mansehra=(73.2, 34.33), Islamabad=(73.0, 33.65), Hakla=(72.83, 33.6), DIKhan=(70.9, 31.83), Zhob=(69.45, 31.34),
         Quetta=(67.01, 30.19), Surab=(66.26, 28.49), Panjgur=(64.1, 26.97), Hoshab=(63.88, 26.02), Turbat=(63.05, 26.0), Gwadar=(62.33, 25.13),
         Taftan=(61.58, 28.95), Nushki=(66.02, 29.55), Dalbandin=(64.4, 28.89), Zahedan=(60.86, 29.5), Karachi=(67.0, 24.87), Hyderabad=(68.37, 25.4),
         Sukkur=(68.86, 27.7), Rohri=(68.9, 27.68), Multan=(71.47, 30.2), Lahore=(74.35, 31.55), Rawalpindi=(73.05, 33.6), Peshawar=(71.58, 34.0),
         Torkham=(71.09, 34.12), Kabul=(69.2, 34.5), Chaman=(66.45, 30.92), Kandahar=(65.7, 31.6), Sibi=(67.88, 29.55), Gujranwala=(74.18, 32.16),
         Jacobabad=(68.44, 28.28), Khanewal=(71.93, 30.3))
road, rail = network('ne_10m_roads'), network('ne_10m_railroads')
LINES = [
    ('cpecN', 'cpec', road, 'Kashgar Tashkurgan Khunjerab Gilgit Chilas Besham Mansehra Islamabad'),
    ('cpecW', 'cpec', road, 'DIKhan Zhob Quetta Surab Panjgur Hoshab Turbat Gwadar'),
    ('n5', 'road', road, 'Karachi Hyderabad Sukkur Multan Lahore Gujranwala Rawalpindi Peshawar'),
    ('torkham', 'road', road, 'Peshawar Torkham Kabul'),
    ('n40', 'road', road, 'Quetta Nushki Dalbandin Taftan Zahedan'),
    ('chaman', 'road', road, 'Quetta Chaman Kandahar'),
    ('ml1', 'rail', rail, 'Karachi Hyderabad Rohri Multan Khanewal Lahore Gujranwala Rawalpindi Peshawar'),
    ('ml3', 'rail', rail, 'Rohri Jacobabad Sibi Quetta Nushki Dalbandin Taftan Zahedan'),
]
lines = {}
for key, kind, net, stops in LINES:
    raw, worst = trace(net, [T[s] for s in stops.split()])
    s = LineString(raw).simplify(0.008)
    lines[key] = [[round(x, 3), round(y, 3)] for x, y in s.coords]
    print(f'{key:8} {kind:5} {sum(km(a, b) for a, b in zip(raw, raw[1:])):6.0f} km  {len(raw)}->{len(s.coords)} pts, worst town offset {worst:.1f} km')
# Motorways and the coastal highway are newer than Natural Earth, so they come from OpenStreetMap (see osm-motorways.json).
for k, c in json.load(open(os.path.join(HERE, 'osm-motorways.json')))['lines'].items():
    lines[k] = [[round(x, 3), round(y, 3)] for x, y in LineString(c).simplify(0.008).coords]
lines['m14'] = [lines['cpecN'][-1], *lines['m14'], lines['cpecW'][0]]
lines['qtta'] = [lines['cpecN'][0], *[[round(x, 3), round(y, 3)] for x, y in LineString(json.load(open(os.path.join(HERE, 'osm-qtta.json')))['lines']['qtta']).simplify(0.008).coords]]

# ---------- planned railway and energy lines ----------
# No surveyed centreline of these is published in usable form, so they are straight links between places that the project documents name.
#   Trans-Afghan railway: Termez, Naibabad, Maidan Shahr, Logar, Kharlachi (framework agreement of 17 July 2025). Hairatan-Naibabad already runs.
#   CASA-1000: World Bank / DABS environmental assessment (provinces and districts of Lots 1-3) and casa-1000.org (converter stations, 500 kV line).
#   TAPI: in Afghanistan beside the Herat-Kandahar highway, so that part is traced on the road; in Pakistan through the construction camps listed by
#   kilometre in ADB document 52167-001 (Table 2-5), which lie close to the pipeline.
hk, _ = trace(road, [(62.2, 34.34), (65.7, 31.6)])
PROJECTS = {
    'uapBuilt': [[67.28, 37.22], [67.417, 37.217], [67.39, 36.792]],
    'uap': [[67.39, 36.792], [68.87, 34.397], [69.03, 33.995], [69.917, 33.824]],
    'casaAC': [[73.0, 40.943], [73.18, 40.85], [73.14, 40.7], [72.79, 40.5], [72.13, 40.24], [71.72, 40.12], [71.35, 40.16], [71.1, 40.19], [70.92, 40.2], [70.82, 40.06], [69.62, 40.29]],   # keeps to Kyrgyzstan and Tajikistan
    'casaTj': [[69.058, 38.045], [68.638, 37.176]],
    'casa': [[68.638, 37.176], [68.868, 36.729], [69.428, 35.532], [69.52, 35.31], [69.679, 34.797], [69.76, 34.59], [70.36, 34.28], [70.98, 34.05], [71.975, 34.015]],
    'tapiBuilt': [[62.35, 37.2], [62.324, 35.275], hk[0]],
    'tapi': [*LineString(hk).simplify(0.008).coords, [66.6, 30.95], [66.6, 30.8], [66.983, 30.5], [67.45, 30.55], [68.017, 30.5], [68.6, 30.317], [69.233, 30.45], [69.717, 30.467], [70.05, 30.267],
             [70.45, 30.133], [70.85, 30.067], [71.317, 30.067], [71.75, 30.083], [72.3, 30.2], [72.933, 30.2], [73.617, 30.333], [73.867, 30.33], [74.025, 30.403]],
}
for k, p in PROJECTS.items():
    lines[k] = [[round(x, 3), round(y, 3)] for x, y in p]

# ---------- sea routes (illustrative) ----------
SEA = {
    'gulf': [[49.6, 28.9], [50.9, 27.7], [52.2, 26.75], [53.6, 26.1], [55.1, 26.05], [55.95, 26.4], [56.5, 26.58], [56.82, 26.3], [57.0, 25.75], [57.9, 25.1], [59.4, 24.6], [61.0, 24.55], [62.0, 24.75], [62.35, 25.06]],
    'karachi': [[61.0, 24.55], [62.6, 24.3], [64.6, 24.3], [66.0, 24.45], [66.85, 24.72]],
    'qasim': [[66.0, 24.45], [66.8, 24.35], [67.15, 24.55]],
    'suez': [[66.0, 24.45], [63.5, 22.6], [60.5, 19.2], [56, 15.8], [51.5, 13.3], [47, 12.2], [44.3, 12.0], [43.28, 12.6], [42.98, 13.1], [42.48, 13.75], [41.85, 14.9], [40, 17.8], [37.8, 21.6], [35.95, 25.2], [34.45, 27.15], [33.75, 27.95], [33.2, 28.6], [32.72, 29.3], [32.55, 29.82]],
    'malacca': [[66.0, 24.45], [67.2, 21.5], [70.5, 16.5], [74, 11.2], [77, 7], [80.3, 5.2], [85, 5.4], [92, 5.9], [95.4, 5.9], [98, 5.3], [99.4, 4.2], [100.3, 3.3], [101.0, 2.7], [101.9, 2.2], [102.8, 1.62], [103.5, 1.16], [103.8, 1.22], [104.1, 1.265], [104.35, 1.33], [104.8, 1.8], [106.5, 5.5], [110, 11.5], [113.3, 17.5], [114.2, 21.9]],
}
def smooth(p, n=8):
    P, out = (lambda i: p[min(len(p) - 1, max(0, i))]), []
    for i in range(len(p) - 1):
        a, b, c, d = P(i - 1), P(i), P(i + 1), P(i + 2)
        for k in range(n):
            t = k / n
            out.append([round(.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3), 3) for j in (0, 1)])
    return out + [p[-1]]
for k, p in SEA.items():
    lines['sea_' + k] = s = smooth(p)
    x = LineString(s).intersection(land)
    assert x.is_empty, f'sea route {k} crosses land near {x.centroid}'

geo = {k: approved[k] for k in ('provinces', 'loc', 'iok', 'seas')}
geo.update(countries=countries, lines=lines)
os.makedirs(os.path.join(HERE, '..', 'data'), exist_ok=True)
out = os.path.join(HERE, '..', 'data', 'traderoutes-geo.js')
with open(out, 'w') as fh:
    fh.write('/* Built by tools/build_traderoutes_data.py. Countries, roads and railways: Natural Earth 1:10m (public domain). Motorways, N-10 and QTTA: OpenStreetMap contributors (ODbL).\n'
             '   Provinces, Kashmir and the Line of Control: the approved atlas geometry, unchanged. */\nconst GEO = ' + json.dumps(geo, separators=(',', ':'), ensure_ascii=False) + ';\n')
print(len(countries), 'countries,', npts, 'points,', os.path.getsize(out) // 1024, 'KB')
