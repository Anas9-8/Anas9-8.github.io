"""Makes the examples for Plan to Package: plan-to-package/beispiele.json.  python tests/make_plan.py <folder with the Zenodo files>
All folders except TREC are invented. Josiah Carberry is the invented researcher that ORCID itself uses for examples."""
import base64, io, json, random, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
random.seed(7)
b64 = lambda data: base64.b64encode(data).decode()

def cells(hot):
    im = Image.new('L', (160, 120), 14); d = ImageDraw.Draw(im)
    for _ in range(9 if hot else 22):
        x, y, r = random.randint(8, 150), random.randint(8, 110), random.randint(6, 10); d.ellipse((x - r, y - r * .8, x + r, y + r * .8), fill=random.randint(90, 210)); d.ellipse((x - 3, y - 3, x + 2, y + 2), fill=235)
    out = io.BytesIO(); im.filter(ImageFilter.GaussianBlur(1.1)).save(out, 'PNG', optimize=True); return b64(out.getvalue())

def growth(start, rate, name='sample_id'):
    rows = [f'{name},time_h,temperature_c,od600']
    for s in ('Y01', 'Y02', 'Y03'):
        for h in range(0, 13, 2): rows.append(f'{s},{h},{start},{min(2.4, .1 * 2 ** (h * rate) + random.uniform(-.01, .01)):.3f}')
    return '\n'.join(rows) + '\n'

A, B, IMG30, IMG39 = growth(30, .36), growth(39, .14), cells(False), cells(True)
README = '''# Yeast at two temperatures (invented practice data)
Growth of baker's yeast at 30 and 39 degrees Celsius, measured every two hours.

## Columns
- `sample_id`: number of the culture, Y01 to Y03
- `time_h`: time since the start, in hours
- `temperature_c`: temperature of the incubator, in degrees Celsius
- `od600`: optical density at 600 nm, no unit

## Licence
CC-BY-4.0
'''
def dataset(path, title, title_en, form, words, licence='https://creativecommons.org/licenses/by/4.0/', host='Zenodo'):
    return {'dataset_id': {'identifier': path, 'type': 'other'}, 'title': title_en, 'title_de': title, 'keyword': words, 'personal_data': 'no', 'sensitive_data': 'no',
            'distribution': [{'title': title_en, 'data_access': 'open', 'format': [form], **({'license': [{'license_ref': licence, 'start_date': '2027-06-01'}]} if licence else {}), **({'host': {'title': host, 'url': 'https://zenodo.org'}} if host else {})}]}
def plan(title, about, sets, orcid='0000-0002-1825-0097', name='Josiah Carberry'):
    return {'dmp': {'title': title, 'description': about, 'language': 'eng', 'created': '2026-12-27T09:00:00Z', 'modified': '2026-12-27T09:00:00Z', 'ethical_issues_exist': 'no', 'dmp_id': {'identifier': 'practice-plan', 'type': 'other'},
                    'contact': {'name': name, 'mbox': 'carberry@example.org', 'contact_id': {'identifier': orcid, 'type': 'orcid'} if orcid else {'identifier': '', 'type': 'orcid'}}, 'dataset': sets}}
ABOUT = 'Growth of yeast cultures at 30 and 39 degrees Celsius with microscope pictures. Invented data for practice.'
SETS = lambda **k: [dataset('messungen/', 'Wachstum in Tabellen', 'Growth tables', 'text/csv', ['yeast', 'growth', 'heat stress'], **k), dataset('bilder/', 'Bilder vom Mikroskop', 'Microscope pictures', 'image/png', ['microscopy'], **k)]
good = [['README.md', README], ['messungen/wachstum_30.csv', A], ['messungen/wachstum_39.csv', B], ['bilder/hefe_30.png', IMG30, 1], ['bilder/hefe_39.png', IMG39, 1]]

torn = B.split('\n'); torn[5] = torn[5].rsplit(',', 1)[0]
people = 'sample_id,patient_name,birth_date,glucose_mmol_l\nP1,Erika Mustermann,1964-08-12,5.4\nP2,Max Mustermann,1971-02-03,6.1\n'
training = [['README.md', README.replace("- `od600`: optical density at 600 nm, no unit\n", '').replace('\n## Licence\nCC-BY-4.0\n', '')], ['messungen/wachstum_30.csv', A], ['messungen/wachstum_30_kopie.csv', A], ['messungen/wachstum_39.csv', '\n'.join(torn)],
            ['messungen/proben.csv', people], ['bilder/hefe_30.png', IMG30, 1], ['bilder/hefe_39.pdf', b64(b'%PDF-1.4\n% invented practice file\n'), 1], ['neu/notiz_final_v2.txt', 'please ask me later\n']]
examples = [
  {'id': 'fragen', 'de': 'Ein Ordner mit Lücken', 'en': 'A folder with gaps', 'plan': plan('Yeast at two temperatures', '', SETS(licence=None), orcid=''), 'files': [['README.md', training[0][1]], *good[1:]],
   'answers': {'explained': 'od600: optical density at 600 nm, no unit', 'licence': 'CC-BY-4.0', 'person': '0000-0002-1825-0097', 'described': ABOUT}},
  {'id': 'training', 'de': 'Übungsordner mit Fehlern', 'en': 'Practice folder with mistakes', 'plan': plan('Yeast at two temperatures', ABOUT, SETS()), 'files': training},
  {'id': 'gut', 'de': 'Ein vorbildlicher Ordner', 'en': 'A model folder', 'plan': plan('Yeast at two temperatures', ABOUT, SETS()), 'files': good},
  {'id': 'fehlt', 'de': 'Die Bilder fehlen', 'en': 'The pictures are missing', 'plan': plan('Yeast at two temperatures', ABOUT, SETS()), 'files': good[:3]},
]
# real public data: only what the program saw in the files is stored, the tables stay at Zenodo
src = Path(sys.argv[1]); NAMES = ['README.md', 'spatial_matrix_raw.csv', 'temporal_matrix_raw.csv', 'spatial_matrix_lsi_vs_tara_raw.csv', 'temporal_matrix_lsi_vs_tara_raw.csv']
trec = plan('Spatial and temporal distances between sampling sites of the TREC expedition', 'Pairwise temporal and spatial distance matrices between 349 sampling sites from the TREC (Traversing European Coastlines) expedition.', [dataset('./', 'Abstände zwischen 349 Messorten', 'Distances between 349 sampling sites', 'text/csv', ['TREC', 'distance-matrix'])], '0000-0003-0841-2707', 'Matej Troják')
trec['dmp']['contact'].pop('mbox'); trec['dmp']['dataset'][0]['distribution'][0]['host']['url'] = 'https://doi.org/10.5281/zenodo.15830268'
examples.insert(1, {'id': 'trec', 'de': 'Echte Daten: TREC-Expedition', 'en': 'Real data: TREC expedition', 'plan': trec, 'real': 'https://doi.org/10.5281/zenodo.15830268', 'load': [[n, f'https://zenodo.org/records/15830268/files/{n}'] for n in NAMES], 'files': []})
out = Path(__file__).parent.parent / 'plan-to-package' / 'beispiele.json'; out.write_text(json.dumps(examples, ensure_ascii=False, indent=1), encoding='utf-8', newline='\n'); print(out.stat().st_size, 'bytes, now: node tools/plan-to-package.mjs --trec', src)
