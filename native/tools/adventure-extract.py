#!/usr/bin/env python3
"""Offline original AS2 Museum/village/Pit art and geometry conversion.

JAVA=/path/to/java FFDEC_JAR=/path/to/ffdec.jar python3 tools/adventure-extract.py
Only SVG and generated TypeScript ship to the browser. Use --check to validate
the checked-in self-contained assets and geometry without Java or source SWFs.
"""
import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import re
import subprocess
import tempfile
import xml.etree.ElementTree as ET

PROJECT = Path(__file__).resolve().parents[1]
LIBRARY = PROJECT.parent / 'legacy/library/content/www.poptropica.com'
SOURCE_MAP = PROJECT.parent / 'legacy/docs/reference/early-source-map.json'
OUT = PROJECT / 'public/assets/early'
GENERATED = PROJECT / 'src/content/early/rooms.generated.ts'
JAVA = os.environ.get('JAVA', '/private/tmp/poptropica-jre/jdk-21.0.13.1+2-jre/Contents/Home/bin/java')
FFDEC = os.environ.get('FFDEC_JAR', '/private/tmp/poptropica-ffdec/ffdec.jar')
SVG = 'http://www.w3.org/2000/svg'
XLINK = 'http://www.w3.org/1999/xlink'
FFNS = 'https://www.free-decompiler.com/flash'
ET.register_namespace('', SVG)
ET.register_namespace('xlink', XLINK)
PINNED = {
    'scenes/islandEarly/sceneMuseum.swf': 'c44b7921f9ca19c8935b25450d5bae517b52275a8e5b91edb08dad620d738fb6',
    'scenes/islandEarly/sceneJamestown.swf': '57e0b57237948acaf37c6d6cd96e7d2922fa41b0c61b1fddb94f3593afe804c7',
    'scenes/islandEarly/scenePit.swf': '4b28bec815bd9ec39dbdf3489dc4dc738a92363bae4ead5988ff99e9916e3912',
    'items/item6.swf': '2ec7b7ca6a4a5ebe7926989a41c71f7565e0ac1bc32751be242a54bf7cfea65d',
}
EXPECTED = {'Museum': (2, 2, 0), 'Jamestown': (41, 6, 3), 'Pit': (18, 3, 3)}


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def ffdec(*args):
    subprocess.run([JAVA, '-Djava.awt.headless=true', '-jar', FFDEC, *map(str, args)],
                   check=True, stdout=subprocess.DEVNULL)


def matrix(tag):
    m = tag.find('matrix')
    return [float(m.get('scaleX', 1)), float(m.get('rotateSkew0', 0)),
            float(m.get('rotateSkew1', 0)), float(m.get('scaleY', 1)),
            int(m.get('translateX', 0)) / 20, int(m.get('translateY', 0)) / 20]


def transform(point, m):
    x, y = point
    a, b, c, d, tx, ty = m
    return {'x': x * a + y * c + tx, 'y': x * b + y * d + ty}


def bounds(points):
    xs, ys = [p['x'] for p in points], [p['y'] for p in points]
    return {'x': min(xs), 'y': min(ys), 'width': max(xs) - min(xs), 'height': max(ys) - min(ys)}


def shape_geometry(tag):
    """Recover convex filled hit polygon and authored stroked ground line.

    All selected source hit symbols use straight edges. Convex hull merges the
    two same-color pieces of the little roof seam, rather than using its AABB.
    """
    points, lines = [], []
    x = y = 0
    fill0 = fill1 = line = 0
    for r in tag.findall('./shapes/shapeRecords/item'):
        kind = r.get('type')
        if kind == 'StyleChangeRecord':
            if r.get('stateMoveTo') == 'true':
                x, y = int(r.get('moveDeltaX', 0)), int(r.get('moveDeltaY', 0))
            if r.get('stateFillStyle0') == 'true': fill0 = int(r.get('fillStyle0', 0))
            if r.get('stateFillStyle1') == 'true': fill1 = int(r.get('fillStyle1', 0))
            if r.get('stateLineStyle') == 'true': line = int(r.get('lineStyle', 0))
        elif kind == 'StraightEdgeRecord':
            old = (x / 20, y / 20)
            x += int(r.get('deltaX', 0)); y += int(r.get('deltaY', 0))
            new = (x / 20, y / 20)
            if fill0 or fill1: points.extend([old, new])
            if line: lines.append((old, new))
        elif kind == 'CurvedEdgeRecord':
            raise ValueError('Curved collision shape needs explicit conversion')
    points = sorted(set(points))
    def cross(a, b, c): return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
    lower, upper = [], []
    for point in points:
        while len(lower) >= 2 and cross(lower[-2], lower[-1], point) <= 0: lower.pop()
        lower.append(point)
    for point in reversed(points):
        while len(upper) >= 2 and cross(upper[-2], upper[-1], point) <= 0: upper.pop()
        upper.append(point)
    return lower[:-1] + upper[:-1], lines


def clean_svg(root):
    for node in root.iter():
        for key in list(node.attrib):
            if key.startswith('{' + FFNS + '}'): del node.attrib[key]


def prefix_ids(root, prefix):
    ids = {n.get('id'): prefix + n.get('id') for n in root.iter() if n.get('id')}
    for n in root.iter():
        for key, value in list(n.attrib.items()):
            if key == 'id': n.set(key, ids[value])
            elif value.startswith('#') and value[1:] in ids: n.set(key, '#' + ids[value[1:]])
            else: n.set(key, re.sub(r'url\(#([^)]*)\)', lambda m: 'url(#' + ids.get(m[1], m[1]) + ')', value))


def sprite_path(directory, symbol):
    return next(directory.glob(f'DefineSprite_{symbol}*/1.svg'))


def layer(parts, path, width, height, opaque=False):
    root = ET.Element('{' + SVG + '}svg', {'width': str(width), 'height': str(height),
                                         'viewBox': f'0 0 {width} {height}'})
    if opaque: ET.SubElement(root, '{' + SVG + '}rect', {'width': str(width), 'height': str(height), 'fill': '#139ffe'})
    for index, (source, m) in enumerate(parts):
        original = ET.parse(source).getroot()
        clean_svg(original); prefix_ids(original, f'p{index}_')
        original.find('{' + SVG + '}g').set('transform', 'matrix(' + ' '.join(map(str, m)) + ')')
        for child in original: root.append(child)
    ET.ElementTree(root).write(path, encoding='utf-8', xml_declaration=True)


def sprite(source, name, scale=1, placement=None):
    root = ET.parse(source).getroot()
    group = root.find('{' + SVG + '}g')
    values = [float(x) for x in re.findall(r'-?\d+(?:\.\d+)?', group.get('transform'))]
    width = float(root.get('width').removesuffix('px'))
    height = float(root.get('height').removesuffix('px'))
    # Settler sprite78 frame1 is an empty, stopped eyelid timeline. FFDec emits
    # a use for it but no corresponding SVG definition. Remove only this known
    # source-empty placement; other dangling references fail validation.
    ids = {n.get('id') for n in root.iter() if n.get('id')}
    for n in list(group):
        if n.get('id') == 'eyelids' and n.get('{' + XLINK + '}href', '')[1:] not in ids:
            group.remove(n)
    # A placed source color-matrix filter is independent of its static paths.
    # SVG offsets use normalized channel units; Flash offsets are 0..255.
    color = placement.find('./surfaceFilterList/item[@type="COLORMATRIXFILTER"]/matrix') if placement is not None else None
    if color is not None:
        values20 = [float(n.text) for n in color]
        for index in [4, 9, 14, 19]: values20[index] /= 255
        defs = root.find('{' + SVG + '}defs')
        if defs is None: defs = ET.SubElement(root, '{' + SVG + '}defs')
        f = ET.SubElement(defs, '{' + SVG + '}filter', {'id': 'sourcePlacementColor', 'color-interpolation-filters': 'sRGB'})
        ET.SubElement(f, '{' + SVG + '}feColorMatrix', {'type': 'matrix', 'values': ' '.join(map(str, values20))})
        group.set('filter', 'url(#sourcePlacementColor)')
    clean_svg(root)
    root.set('viewBox', f'0 0 {width} {height}')
    ET.ElementTree(root).write(OUT / name, encoding='utf-8', xml_declaration=True)
    return {'src': '/assets/early/' + name, 'width': width * scale, 'height': height * scale,
            'originX': values[-2] * scale, 'originY': values[-1] * scale}


def geometry(xml, reference):
    tags = {int(t.get('spriteId') or t.get('shapeId')): t for t in xml.findall('./tags/item')
            if t.get('spriteId') or t.get('shapeId')}
    scene = tags[reference['sceneSpriteId']]
    placed = {int(t.get('depth')): t for t in scene.findall('./subTags/item') if t.get('characterId')}
    platforms, walls, ropes, frozen = [], [], [], []
    for c in reference['collisionInstances']:
        handler = c['handler']
        if handler not in ['groundHit', 'platformHit', 'platformMovingHit', 'wallHit', 'climbHit']: continue
        # The ship and its collision clips are hidden/disabled by source init.
        if str(c['name']).startswith('shipHit'): continue
        placed_tag = placed[c['depth']]
        hit_sprite = tags[c['symbolId']]
        hit_shape = next(tags[int(t.get('characterId'))] for t in hit_sprite.findall('./subTags/item') if t.get('characterId') and int(t.get('characterId')) in tags)
        polygon, lines = shape_geometry(hit_shape)
        m = matrix(placed_tag)
        polygon = [transform(p, m) for p in polygon]
        region = {'id': 'depth-' + str(c['depth']), 'x': m[4], 'y': m[5], **{k: v for k, v in bounds(polygon).items() if k in ['width', 'height']},
                  'bounds': bounds(polygon), 'polygon': polygon, 'rotation': math.degrees(math.atan2(m[1], m[0]))}
        if handler == 'climbHit':
            region['base'] = c['parameters'].get('base', False); ropes.append(region)
        elif handler == 'wallHit': walls.append(region)
        else:
            if len(lines) != 1: raise ValueError(f'Expected one ground line for {c}')
            p1, p2 = [transform(p, m) for p in lines[0]]
            platforms.append({'id': region['id'], 'kind': 'ground' if handler == 'groundHit' else 'platform',
                              'x1': p1['x'], 'y1': p1['y'], 'x2': p2['x'], 'y2': p2['y'],
                              'bounds': region['bounds'], 'polygon': polygon})
            if handler == 'platformMovingHit': frozen.append(region['id'])
    return platforms, walls, ropes, frozen, placed


def extract():
    for path, expected in PINNED.items():
        if sha(LIBRARY / path) != expected: raise ValueError('Source differs: ' + path)
    source_map = json.loads(SOURCE_MAP.read_text())
    refs = {r['id']: r for r in source_map['rooms']}
    OUT.mkdir(parents=True, exist_ok=True); GENERATED.parent.mkdir(parents=True, exist_ok=True)
    rooms, evidence = {}, {}
    with tempfile.TemporaryDirectory(prefix='poptropica-adventure-') as tmp:
        tmp = Path(tmp)
        exports, xmls = {}, {}
        for room_name, ids in [('Museum', '80'), ('Jamestown', '37,63,82,122'), ('Pit', '17,24,28,70')]:
            source = LIBRARY / f'scenes/islandEarly/scene{room_name}.swf'
            ffdec('-swf2xml', source, tmp / f'{room_name}.xml')
            # Explicit numeric prefixes avoid FFDec 26.5's all:1 CLI bug.
            selected_frames = ','.join(symbol + ':1' for symbol in ids.split(','))
            ffdec('-select', selected_frames, '-selectid', ids, '-format', 'sprite:svg', '-export', 'sprite', tmp / room_name, source)
            xmls[room_name] = ET.parse(tmp / f'{room_name}.xml').getroot(); exports[room_name] = tmp / room_name
        ffdec('-selectid', '69,123', '-format', 'shape:svg', '-export', 'shape', exports['Jamestown'], LIBRARY / 'scenes/islandEarly/sceneJamestown.swf')
        ffdec('-selectid', '68', '-format', 'shape:svg', '-export', 'shape', exports['Pit'], LIBRARY / 'scenes/islandEarly/scenePit.swf')
        ffdec('-selectid', '6', '-format', 'shape:svg', '-export', 'shape', tmp / 'item6', LIBRARY / 'items/item6.swf')
        for name in ['Museum', 'Jamestown', 'Pit']:
            ref, xml, directory = refs[name], xmls[name], exports[name]
            width, height = ref['bounds']['rightLimit'], ref['bounds']['downLimit']
            platforms, walls, ropes, frozen, placed = geometry(xml, ref)
            layers = []
            if name == 'Jamestown':
                layer([(sprite_path(directory, 37), [.88, 0, 0, .88, 0, 0])], OUT / 'jamestown-backdrop.svg', width, height, True)
                layers.append({'id': 'backdrop', 'src': '/assets/early/jamestown-backdrop.svg', 'x': 0, 'y': 0, 'width': width, 'height': height, 'parallax': .8, 'foreground': False})
            bg_symbol = {'Museum': 80, 'Jamestown': 63, 'Pit': 24}[name]
            parts = [(sprite_path(directory, bg_symbol), [1, 0, 0, 1, 0, 0])]
            if name == 'Pit':
                # Two moving ledges frozen at their authored initial placements.
                parts += [(sprite_path(directory, 28), matrix(p)) for p in placed.values() if p.get('characterId') == '28']
            asset = name.lower() + '-background.svg'
            layer(parts, OUT / asset, width, height)
            layers.append({'id': 'background', 'src': '/assets/early/' + asset, 'x': 0, 'y': 0, 'width': width, 'height': height, 'parallax': 1, 'foreground': False})
            fg = []
            if name == 'Jamestown':
                fg = [(directory / '69.svg', [1, 0, 0, 1, 0, 0]), (directory / '123.svg', [1, 0, 0, 1, 0, 0])]
                fg += [(sprite_path(directory, 122), matrix(p)) for p in placed.values() if p.get('characterId') == '122']
            elif name == 'Pit':
                fg = [(directory / '68.svg', [1, 0, 0, 1, 0, 0])]
                fg += [(sprite_path(directory, 70), matrix(p)) for p in placed.values() if p.get('characterId') == '70']
            if fg:
                asset = name.lower() + '-foreground.svg'; layer(fg, OUT / asset, width, height)
                layers.append({'id': 'foreground', 'src': '/assets/early/' + asset, 'x': 0, 'y': 0, 'width': width, 'height': height, 'parallax': 1, 'foreground': True})
            exits = []
            for e in ref['exits']:
                route = next((r for r in source_map['roomGraph'] if r['from'] == name and r['exitDepth'] == e['depth']), None)
                if not route or route['to'] != 'City2': continue
                exits.append({'id': name.lower() + '-to-main-street', 'label': e['label'], 'bounds': e['worldDisplayBounds'],
                              'approach': {'x': e['matrix']['tx'], 'y': e['matrix']['ty']},
                              'destination': {'roomId': 'Early/City2', 'spawn': route['spawn']}})
            start = {'Museum': {'x': 615, 'y': 740}, 'Jamestown': {'x': 30, 'y': 800}, 'Pit': {'x': 810, 'y': 90}}[name]
            rooms['Early/' + name] = {'id': 'Early/' + name, 'name': {'Museum': 'The Museum', 'Jamestown': 'Early Poptropica', 'Pit': 'The Pit'}[name],
                'width': width, 'height': height, 'groundY': {'Museum': 767, 'Jamestown': 807, 'Pit': 1696.75}[name],
                'baseGround': ref['baseGround'], 'gravity': ref['gravity'], 'start': start,
                'viewport': {'width': 640, 'height': 480}, 'camera': {'panMax': 70, 'easeDivisor': 4, 'feetOffsetY': 90, 'backdropScale': .88},
                'layers': layers, 'platforms': platforms, 'walls': walls, 'ropes': ropes, 'exits': exits, 'npcs': [], 'pickups': [],
                'sources': [{'path': ref['evidence']['swf'], 'sha256': PINNED[ref['evidence']['swf']]}]}
            evidence[name] = {'sceneSprite': ref['sceneSpriteId'], 'staticPlatforms': len(platforms) - len(frozen),
                              'frozenMovingPlatforms': frozen, 'walls': len(walls), 'ropes': len(ropes),
                              'omittedHandlers': sorted(set(c['handler'] for c in ref['collisionInstances']) - {'groundHit', 'platformHit', 'platformMovingHit', 'wallHit', 'climbHit'})}
        owner_place = next(p for p in geometry(xmls['Jamestown'], refs['Jamestown'])[-1].values() if p.get('name') == 'settler3')
        settler = sprite(sprite_path(exports['Jamestown'], 82), 'pig-owner.svg', float(owner_place.find('matrix').get('scaleX')), owner_place)
        guide = sprite(sprite_path(exports['Jamestown'], 82), 'museum-guide.svg', .23999023)
        rooms['Early/Jamestown']['npcs'] = [{'id': 'pig-owner', 'name': 'Pig Owner', 'x': 2020, 'y': 807.5, 'sprite': settler, 'dialogueId': 'pig-owner'}]
        # The foundation guide is a source pixel settler reused as a new role;
        # it is not falsely presented as the dynamically assembled Museum cast.
        rooms['Early/Museum']['npcs'] = [{'id': 'museum-guide', 'name': 'Museum Guide', 'x': 109.2, 'y': 767, 'sprite': guide, 'dialogueId': 'museum-guide'}]
        rooms['Early/Museum']['sources'].append({'path': 'scenes/islandEarly/sceneJamestown.swf', 'sha256': PINNED['scenes/islandEarly/sceneJamestown.swf']})
        pig = sprite(sprite_path(exports['Pit'], 17), 'pig-pickup.svg')
        rooms['Early/Pit']['pickups'] = [{'id': 'early-pig', 'itemId': '6', 'x': 918, 'y': 1685, 'sprite': pig}]
        icon = sprite(tmp / 'item6/6.svg', 'pig-item-icon.svg')
    GENERATED.write_text('// Generated offline by tools/adventure-extract.py. No SWF runtime.\nimport type { WorldRoom } from "../types";\n\nexport const adventureRooms: Record<string, WorldRoom> = ' + json.dumps(rooms, indent=2) + ';\n\nexport const pigItemIcon = ' + json.dumps(icon, indent=2) + ' as const;\n')
    provenance = {'schema': 'native-adventure-assets/v1', 'tool': 'JPEXS FFDec 26.5.0', 'ffdecSha256': sha(Path(FFDEC)),
        'sourceMapSha256': sha(SOURCE_MAP), 'sources': [{'path': p, 'sha256': h} for p, h in PINNED.items()],
        'geometry': evidence, 'assets': {p.name: sha(p) for p in sorted(OUT.glob('*.svg'))},
        'limitations': ['Museum guide reuses original pixel settler; dynamic Museum costume cast is not converted.',
                        'Pit moving ledges frozen at source initial placement; enemies/ceiling behavior omitted.',
                        'NPC poses static; new dialogue/quest orchestration is authored TypeScript.',
                        'Jamestown ship, flag, bucket, reward NPC and disabled ship hits omitted.']}
    (OUT / 'provenance.json').write_text(json.dumps(provenance, indent=2) + '\n')
    check()


def check():
    text = GENERATED.read_text()
    rooms = json.loads(text.split(' = ', 1)[1].split(';\n\nexport const pigItemIcon')[0])
    provenance = json.loads((OUT / 'provenance.json').read_text())
    for name, counts in EXPECTED.items():
        room = rooms['Early/' + name]
        actual = tuple(len(room[k]) for k in ['platforms', 'walls', 'ropes'])
        if actual != counts: raise ValueError(f'{name} geometry count {actual} != expected {counts}')
        if len(room['exits']) != 1 or room['exits'][0]['destination']['roomId'] != 'Early/City2': raise ValueError('Unexpected exit')
        for surface in room['platforms']:
            if len(surface['polygon']) < 3: raise ValueError('Invalid collision polygon')
    for filename, expected in provenance['assets'].items():
        path = OUT / filename
        if sha(path) != expected: raise ValueError('Asset differs from generated provenance: ' + filename)
        root = ET.parse(path).getroot()
        ids = {n.get('id') for n in root.iter() if n.get('id')}
        for n in root.iter():
            if n.tag.rsplit('}', 1)[-1] in ['script', 'foreignObject']: raise ValueError('Executable SVG node')
            for key, value in n.attrib.items():
                if key.rsplit('}', 1)[-1] in ['href', 'src'] and not (value.startswith('#') or value.startswith('data:image/')): raise ValueError('External SVG dependency')
                if value.startswith('#') and key.endswith('href') and value[1:] not in ids: raise ValueError('Unresolved SVG reference')
                for match in re.findall(r'url\(#([^)]*)\)', value):
                    if match not in ids: raise ValueError('Unresolved SVG URL reference')
    print('Verified three source rooms, geometry counts, exit destinations and', len(provenance['assets']), 'self-contained SVG assets.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    check() if args.check else extract()
