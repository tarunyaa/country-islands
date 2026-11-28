#!/usr/bin/env python3
"""Offline City2 SVG/collision export. No SWF interpreter ships to the browser.

python3 tools/room-extract.py --java /path/to/java --ffdec /path/to/ffdec.jar
Requires FFDec 26.5.0 and the preserved AS2 files beside this project.
"""
import argparse
import hashlib
import json
import math
import re
import subprocess
import tempfile
from pathlib import Path
import xml.etree.ElementTree as ET

PROJECT = Path(__file__).resolve().parents[1]
LIBRARY = PROJECT.parent / 'legacy/library/content/www.poptropica.com'
SVG = 'http://www.w3.org/2000/svg'
XLINK = 'http://www.w3.org/1999/xlink'
PINNED = {
    'scenes/islandEarly/sceneCity2.swf': 'abed7786d57dbff6f8d0ebecbc87bcf412b05475974f5a925f4b367e1f679b02',
    'framework.swf': 'f02e300deb3917f56b863a30a2609d84403e84311e3c8e1a55bda6f2bfcb3774',
}
ET.register_namespace('', SVG)
ET.register_namespace('xlink', XLINK)
ET.register_namespace('ffdec', 'https://www.free-decompiler.com/flash')


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def command(args, *values):
    subprocess.run([args.java, '-Djava.awt.headless=true', '-jar', args.ffdec,
                    *map(str, values)], check=True)


def prefix_ids(element, prefix):
    ids = {node.get('id'): prefix + node.get('id') for node in element.iter() if node.get('id')}
    for node in element.iter():
        for key, value in list(node.attrib.items()):
            if key == 'id':
                node.set(key, ids[value])
            elif value.startswith('#') and value[1:] in ids:
                node.set(key, '#' + ids[value[1:]])
            else:
                node.set(key, re.sub(r'url\(#([^)]*)\)', lambda m: 'url(#' + ids.get(m[1], m[1]) + ')', value))


def room_svg(parts, output, opaque=False):
    root = ET.Element(f'{{{SVG}}}svg', {'width': '3150', 'height': '1320', 'viewBox': '0 0 3150 1320'})
    if opaque:
        ET.SubElement(root, f'{{{SVG}}}rect', {'width': '3150', 'height': '1320', 'fill': '#139ffe'})
    for number, (path, transform) in enumerate(parts):
        original = ET.parse(path).getroot()
        prefix_ids(original, f'p{number}_')
        # FFDec adds a translation to fit the exported bounds. Restore SWF origin.
        original.find(f'{{{SVG}}}g').set('transform', transform)
        for node in original:
            root.append(node)
    ET.ElementTree(root).write(output, encoding='utf-8', xml_declaration=True)


def image_info(path):
    root = ET.parse(path).getroot()
    width, height = float(root.get('width').replace('px', '')), float(root.get('height').replace('px', ''))
    values = re.findall(r'-?[\d.]+', root.find(f'{{{SVG}}}g').get('transform'))
    return {'width': width, 'height': height, 'hotspot': {'x': float(values[-2]), 'y': float(values[-1])}}


def placed_bounds(shape, matrix):
    """Flash's world AABB for a placed collision clip's source shape bounds."""
    bounds = shape.find('shapeBounds')
    a = float(matrix.get('scaleX', '1'))
    b = float(matrix.get('rotateSkew0', '0'))
    c = float(matrix.get('rotateSkew1', '0'))
    d = float(matrix.get('scaleY', '1'))
    tx = int(matrix.get('translateX', '0')) / 20
    ty = int(matrix.get('translateY', '0')) / 20
    points = [(tx + a * x / 20 + c * y / 20, ty + b * x / 20 + d * y / 20)
              for x in (int(bounds.get('Xmin')), int(bounds.get('Xmax')))
              for y in (int(bounds.get('Ymin')), int(bounds.get('Ymax')))]
    left, top = min(x for x, _ in points), min(y for _, y in points)
    right, bottom = max(x for x, _ in points), max(y for _, y in points)
    return {key: round(value, 6) for key, value in
            {'x': left, 'y': top, 'width': right - left, 'height': bottom - top}.items()}


def placed_polygon(shape, matrix):
    """Filled collision vertices, preserving rotated hit shapes rather than AABB."""
    b = shape.find('shapeBounds')
    left, right = int(b.get('Xmin')) / 20, int(b.get('Xmax')) / 20
    top, bottom = int(b.get('Ymin')) / 20, int(b.get('Ymax')) / 20
    # Shape174 is a triangular roof seam; other selected hit shapes are rectangles.
    vertices = [(left, top), (right, top), ((left + right) / 2, bottom)] if shape.get('shapeId') == '174' else [(left, top), (right, top), (right, bottom), (left, bottom)]
    a, b = float(matrix.get('scaleX', '1')), float(matrix.get('rotateSkew0', '0'))
    c, d = float(matrix.get('rotateSkew1', '0')), float(matrix.get('scaleY', '1'))
    tx, ty = int(matrix.get('translateX', '0')) / 20, int(matrix.get('translateY', '0')) / 20
    return [{'x': round(tx + a * x + c * y, 6), 'y': round(ty + b * x + d * y, 6)} for x, y in vertices]


def extract(args):
    scene = args.library / 'scenes/islandEarly/sceneCity2.swf'
    framework = args.library / 'framework.swf'
    for relative, expected in PINNED.items():
        if digest(args.library / relative) != expected:
            raise ValueError('Preserved source hash differs: ' + relative)
    out = PROJECT / 'public/assets/city2'
    out.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='poptropica-room-') as temp:
        temp = Path(temp)
        command(args, '-swf2xml', scene, temp / 'scene.xml')
        command(args, '-selectid', '78,158,184', '-format', 'sprite:svg', '-export', 'sprite', temp / 'scene', scene)
        command(args, '-selectid', '182', '-format', 'shape:svg', '-export', 'shape', temp / 'scene', scene)
        command(args, '-selectid', '55,49,52', '-format', 'sprite:svg', '-export', 'sprite', temp / 'cursor', framework)
        command(args, '-selectid', '47,50,53,54', '-format', 'shape:svg', '-export', 'shape', temp / 'cursor', framework)

        room_svg([(temp / 'scene/DefineSprite_78/1.svg', 'scale(0.88)')], out / 'backdrop.svg', opaque=True)
        room_svg([(temp / 'scene/DefineSprite_158/1.svg', 'translate(0 0)')], out / 'background.svg')
        room_svg([(temp / 'scene/182.svg', 'translate(0 0)'),
                  (temp / 'scene/DefineSprite_184/1.svg', 'translate(795.2 756.05)')], out / 'foreground.svg')

        cursors = {}
        for frame, state in enumerate(('side', 'up', 'down', 'none'), start=1):
            source = temp / f'cursor/DefineSprite_55/{frame}.svg'
            destination = out / f'cursor-{state}.svg'
            destination.write_bytes(source.read_bytes())
            cursors[state] = {'src': '/assets/city2/' + destination.name, **image_info(destination)}

        # Heads and tail are separate so the original distance-dependent tail
        # stretch can be reproduced without stretching the arrow head.
        for shape, state in ((47, 'side'), (50, 'up'), (53, 'down'), (54, 'none')):
            source = temp / f'cursor/{shape}.svg'
            destination = out / f'cursor-{state}-head.svg'
            destination.write_bytes(source.read_bytes())
            cursors[state]['head'] = {'src': '/assets/city2/' + destination.name, **image_info(destination)}
        tail = out / 'cursor-tail.svg'
        tail.write_bytes((temp / 'cursor/DefineSprite_49/1.svg').read_bytes())
        up_tail = out / 'cursor-up-tail.svg'
        up_tail.write_bytes((temp / 'cursor/DefineSprite_52/1.svg').read_bytes())
        cursors['up']['tail'] = {'src': '/assets/city2/' + up_tail.name, 'x': 17.15, **image_info(up_tail)}

        root = ET.parse(temp / 'scene.xml').getroot()
        timeline = next(tag for tag in root.findall('./tags/item') if tag.get('spriteId') == '185')
        shapes = {tag.get('shapeId'): tag for tag in root.findall('./tags/item') if tag.get('shapeId')}
        collision_shapes = {'19': '18', '171': '170', '175': '174', '173': '172', '180': '179'}
        platforms = []
        walls, ropes = [], []
        for tag in timeline.findall('./subTags/item'):
            character = tag.get('characterId')
            if character not in collision_shapes:
                continue
            matrix = tag.find('matrix')
            a = float(matrix.get('scaleX', '1'))
            b = float(matrix.get('rotateSkew0', '0'))
            c = float(matrix.get('rotateSkew1', '0'))
            d = float(matrix.get('scaleY', '1'))
            x = int(matrix.get('translateX', '0')) / 20
            y = int(matrix.get('translateY', '0')) / 20
            bounds = placed_bounds(shapes[collision_shapes[character]], matrix)
            polygon = placed_polygon(shapes[collision_shapes[character]], matrix)
            if character in ('173', '180'):
                region = {'id': 'depth-' + tag.get('depth'), 'x': x, 'y': y,
                          'width': bounds['width'], 'height': bounds['height'],
                          'rotation': round(math.degrees(math.atan2(b, a)), 6),
                          'bounds': bounds, 'polygon': polygon, 'sourceSprite': int(character)}
                if character == '180':
                    region['base'] = False
                    ropes.append(region)
                else:
                    walls.append(region)
                continue
            # The explicit line in 19/171 is local (-50,0)..(50,0).
            # 175 is a small seam connector (-5,.05)..(5.1,0).
            points = ((-5, .05), (5.1, 0)) if character == '175' else ((-50, 0), (50, 0))
            (px1, py1), (px2, py2) = points
            platforms.append({
                'id': 'depth-' + tag.get('depth'), 'sourceSprite': int(character),
                'sourceName': tag.get('name'), 'kind': 'ground' if character == '171' else 'platform',
                'bounds': bounds, 'polygon': polygon,
                'x1': round(x + a * px1 + c * py1, 5), 'y1': round(y + b * px1 + d * py1, 5),
                'x2': round(x + a * px2 + c * py2, 5), 'y2': round(y + b * px2 + d * py2, 5),
            })

    data = {
        'id': 'Early/City2', 'name': 'Main Street', 'width': 3150, 'height': 1320,
        'groundY': 1255.6, 'baseGround': 1482, 'gravity': 1.5, 'fps': 31,
        'start': {'x': 897, 'y': 560},
        'viewport': {'width': 640, 'height': 480},
        'camera': {'panMax': 70, 'easeDivisor': 4, 'feetOffsetY': 90, 'backdropScale': .88},
        'layers': [
            {'id': 'backdrop', 'src': '/assets/city2/backdrop.svg', 'x': 0, 'y': 0, 'width': 3150, 'height': 1320, 'parallax': .8, 'foreground': False},
            {'id': 'background', 'src': '/assets/city2/background.svg', 'x': 0, 'y': 0, 'width': 3150, 'height': 1320, 'parallax': 1, 'foreground': False},
            {'id': 'foreground', 'src': '/assets/city2/foreground.svg', 'x': 0, 'y': 0, 'width': 3150, 'height': 1320, 'parallax': 1, 'foreground': True},
        ],
        'platforms': platforms,
        'walls': walls, 'ropes': ropes,
        'cursors': {**cursors, 'tail': {'src': '/assets/city2/cursor-tail.svg', 'x': 17.15, **image_info(tail)}, 'scale': .8, 'alpha': .5},
        'sources': [
            {'path': 'scenes/islandEarly/sceneCity2.swf', 'sha256': digest(scene), 'symbols': {'backdrop': 78, 'background': 158, 'foreground': 182, 'blimp': 184, 'scene': 185}},
            {'path': 'framework.swf', 'sha256': digest(framework), 'symbols': {'directionalCursor': 55}},
        ],
    }
    (out / 'provenance.json').write_text(json.dumps({'tool': 'JPEXS FFDec 26.5.0', 'sources': data['sources'], 'assets': {p.name: digest(p) for p in sorted(out.glob('*.svg'))}}, indent=2) + '\n')
    (PROJECT / 'src/data/city2.ts').write_text('// Generated by tools/room-extract.py from preserved AS2 assets.\nexport const city2 = ' + json.dumps(data, indent=2) + ' as const;\n')
    print('Wrote City2 static SVG layers, original cursor assets, and', len(platforms), 'source-derived collision lines.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--java', required=True)
    parser.add_argument('--ffdec', required=True)
    parser.add_argument('--library', type=Path, default=LIBRARY)
    extract(parser.parse_args())
