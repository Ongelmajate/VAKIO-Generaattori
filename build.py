from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZipInfo

def read(name):
    return Path(name).read_text(encoding='utf-8')

dist = Path('dist')
dist.mkdir(exist_ok=True)
html = (read('shell.html').replace('_DATA_', read('examples.json'))
        .replace('_ENGINE_', '\n'.join(read(name) for name in
                 ('pricing.js', 'bookmaker.js', 'engine.js', 'transfer.js')))
        .replace('_UI_', read('ui.js')))
for name in ('index', 'VAKIO_13_Hajarivit'):
    (dist / (name + '.html')).write_bytes(html.encode('utf-8'))

with ZipFile(dist / 'Vakio-siirto.zip', 'w') as bundle:
    for name in ('manifest.json', 'generator.js', 'background.js', 'veikkaus.js', 'OHJE.txt'):
        bundle.writestr(ZipInfo(name), read('extension/' + name), compress_type=ZIP_DEFLATED)
