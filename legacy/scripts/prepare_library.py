#!/usr/bin/env python3
"""Verify the preservation ZIP, inventory it, then extract it without execution."""
import hashlib
import json
import stat
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ARCHIVE = ROOT / '.downloads/as2.zip'
EXPECTED = {'md5':'ae2c424a2e38396636248a87f9eed0f1','sha1':'042481d98e11d1c3aa4352f47fb6edc0687a6290'}
if ARCHIVE.stat().st_size != 218834123:
    raise ValueError('Wrong archive size')
hashes = {name:hashlib.new(name) for name in ('md5','sha1','sha256')}
with ARCHIVE.open('rb') as stream:
    for block in iter(lambda:stream.read(1048576),b''):
        for h in hashes.values():h.update(block)
for name,value in EXPECTED.items():
    if hashes[name].hexdigest() != value:raise ValueError('Wrong '+name)
with zipfile.ZipFile(ARCHIVE) as source:
    files = source.infolist()
    for entry in files:
        p = Path(entry.filename)
        if p.is_absolute() or '..' in p.parts or '\\' in entry.filename:raise ValueError('Unsafe path')
        if stat.S_ISLNK(entry.external_attr >> 16):raise ValueError('Symlink')
        if p.suffix.lower() in ('.exe','.dll','.cmd','.bat','.app'):raise ValueError('Executable')
    bad = source.testzip()
    if bad:raise ValueError('CRC mismatch: '+bad)
    destination = ROOT / 'library'
    source.extractall(destination)
    inventory = [{'path':e.filename,'bytes':e.file_size,'crc32':f'{e.CRC:08x}'} for e in files]
manifest = {'schema':1,'source':{'url':'https://archive.org/download/poptropica-gamezips/AS2/83e1b5e7-4282-4bbd-868e-dcfa965e4abf.zip','identifier':'poptropica-gamezips','guide':'https://flashpointarchive.org/datahub/Legacy_Poptropica_Support'},'archive':{'bytes':ARCHIVE.stat().st_size,**{k:v.hexdigest() for k,v in hashes.items()},'fileCount':len(files)},'libraryRoot':'library/content/www.poptropica.com','entry':{'swf':'framework.swf','width':1010,'height':645,'flashvars':{'desc':'City2','island':'Early','startup_path':'gameplay','state':'return_user_standard'}},'files':inventory}
(ROOT / 'library-manifest.json').write_text(json.dumps(manifest,indent=2))
print('Verified/extracted',len(files),'files')
