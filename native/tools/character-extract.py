#!/usr/bin/env python3
"""Offline, bounded AS2 avatar conversion. No SWF parser ships to the browser.

JAVA and FFDEC_JAR may point at an existing JPEXS installation. Run from anywhere.
The output is original SVG paths and sampled display-list matrices, not screenshots
or a recreated approximation of the rig. Frame scripts are ported separately.
"""
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import xml.etree.ElementTree as ET

PROJECT = Path(__file__).resolve().parents[1]
LIBRARY = PROJECT.parent / 'legacy/library/content/www.poptropica.com'
OUT = PROJECT / 'public/assets/character'
JAVA = os.environ.get('JAVA', '/private/tmp/poptropica-jre/jdk-21.0.13.1+2-jre/Contents/Home/bin/java')
FFDEC = os.environ.get('FFDEC_JAR', '/private/tmp/poptropica-ffdec/ffdec.jar')
SVG = 'http://www.w3.org/2000/svg'
NS = {'s': SVG}
ET.register_namespace('', SVG)
ET.register_namespace('xlink', 'http://www.w3.org/1999/xlink')
SKIN = '#ffcc99'  # 16764057, a normalSkinColors entry in the original source.
HAIR = '#8e3d06'  # 9321734, a normalHairColors entry in the original source.
SOURCE_HASHES = {
    'char.swf': 'cc47d6e30387483ee2d0b7b5f8e9333b517ec263934b4cf7858e5f0f63058ffa',
    'avatar_head.swf': '66520329fda010d52fd7f60a0fca38155225842e0d56fe93277609eaa25a0375',
    'avatar_body.swf': 'a706fbc991bf44ca7971c5891510387da0e15f6682c0088b13d5c968f024f849',
    'avatarParts/hair/avatar_hair_1.swf': '29aa1962056a1ba5c7e8129e1e589e1fe18a9722d5fd6925cd37f8c528aef269',
    'avatarParts/shirt/avatar_shirt_1.swf': '68155070b817e56357c06ceb3d04595b0d8c463f4d88af123d817e579036f6fa',
    'avatarParts/pants/avatar_pants_1.swf': 'e6baadc353e395a0c67780f9837d8265e3faccd54bfe97067803ccb66eaf8696',
}


def ffdec(*args):
    subprocess.run([JAVA, '-Djava.awt.headless=true', '-jar', FFDEC, *map(str, args)],
                   check=True, stdout=subprocess.DEVNULL)


def svg_asset(source, name, viewport=None, hidden=(), recolor=(), hidden_symbols=()):
    root = ET.parse(source).getroot()
    group = root.find('s:g', NS)
    # Sprite exports add a translation to place their full bounding box at 0,0.
    # Recover the source local origin instead. Frame exports use a stage viewport.
    matrix = [float(x) for x in re.findall(r'-?\d+(?:\.\d+)?', group.get('transform', ''))]
    if viewport is None:
        width = float(root.get('width').removesuffix('px'))
        height = float(root.get('height').removesuffix('px'))
        viewport = [-matrix[4], -matrix[5], width, height]
    group.set('transform', 'matrix(1 0 0 1 0 0)')
    for parent in root.iter():
        for child in list(parent):
            if child.get('id') in hidden or int(child.get('{https://www.free-decompiler.com/flash}characterId', '-1')) in hidden_symbols:
                parent.remove(child)
    for node in root.iter():
        if node.get('fill') == '#ffcc66':
            node.set('fill', SKIN)
    if 'hair' in recolor:
        # Color.setRGB(hair.hairShape) overrides every solid fill inside that
        # symbol; this selected hair has one solid path and no separate details.
        for node in root.findall('.//s:path', NS):
            if node.get('fill') != 'none':
                node.set('fill', HAIR)
    x, y, w, h = viewport
    root.set('viewBox', f'{x} {y} {w} {h}')
    root.set('width', str(w))
    root.set('height', str(h))
    # The runtime doesn't need FFDec metadata, only standard SVG elements.
    for node in root.iter():
        for key in list(node.attrib):
            if key.startswith('{https://www.free-decompiler.com/flash}'):
                del node.attrib[key]
    ET.ElementTree(root).write(OUT / f'{name}.svg', encoding='utf-8', xml_declaration=True)
    return {'file': f'{name}.svg', 'viewBox': viewport}


def matrix(tag):
    m = tag.find('matrix')
    if m is None:
        return None
    return [float(m.get('scaleX', 1)), float(m.get('rotateSkew0', 0)),
            float(m.get('rotateSkew1', 0)), float(m.get('scaleY', 1)),
            int(m.get('translateX', 0)) / 20, int(m.get('translateY', 0)) / 20]


def timeline(root):
    sprite = root.find("./tags/item[@spriteId='464']")
    display = {}
    frames = []
    labels = {}
    frame = 1
    for tag in sprite.find('subTags'):
        kind = tag.get('type')
        if frame > 625:
            break
        if kind == 'FrameLabelTag':
            labels[tag.get('name')] = frame
        elif kind.startswith('PlaceObject'):
            depth = int(tag.get('depth'))
            item = display.get(depth, {}).copy() if tag.get('placeFlagMove') == 'true' else {}
            if tag.get('name') is not None:
                item['name'] = tag.get('name')
            if tag.get('characterId') is not None:
                item['symbol'] = int(tag.get('characterId'))
            if matrix(tag) is not None:
                item['matrix'] = matrix(tag)
            display[depth] = item
        elif kind.startswith('RemoveObject'):
            display.pop(int(tag.get('depth')), None)
        elif kind == 'ShowFrameTag':
            frames.append({item['name']: item['matrix'] for _, item in sorted(display.items())
                           if 'name' in item and 'matrix' in item})
            frame += 1
    avatar = root.find("./tags/item[@name='avatar']")
    return {'fps': float(root.get('frameRate')), 'avatarMatrix': matrix(avatar),
            'labels': labels, 'frames': frames,
            'clips': {
                'stand': {'start': 3, 'end': 44, 'loop': 4},
                'walk': {'start': 45, 'end': 78, 'loop': 54},
                'run': {'start': 79, 'end': 102, 'loop': 86},
                'jump1': {'start': 103, 'end': 135},
                'land1': {'start': 136, 'end': 146},
                'jump2': {'start': 147, 'end': 165},
                'land2': {'start': 166, 'end': 177},
                'falling': {'start': 178, 'end': 204},
                'skid': {'start': 205, 'end': 230},
                'roll': {'start': 429, 'end': 442},
                'duckroll': {'start': 443, 'end': 461},
                'push': {'start': 462, 'end': 499, 'loop': 475},
                'climb': {'start': 602, 'end': 617, 'loop': 605},
                'climbdown': {'start': 618, 'end': 625},
                'duck': {'start': 592, 'end': 601},
            }}


def main():
    sources = list(SOURCE_HASHES)
    for source, expected in SOURCE_HASHES.items():
        actual = hashlib.sha256((LIBRARY / source).read_bytes()).hexdigest()
        if actual != expected:
            raise ValueError(f'Source hash mismatch for {source}: {actual}; expected {expected}')
    OUT.mkdir(parents=True, exist_ok=True)
    for previous in OUT.glob('*.svg'):
        previous.unlink()
    with tempfile.TemporaryDirectory(prefix='classic-avatar-') as temp:
        temp = Path(temp)
        xml_path = temp / 'char.xml'
        ffdec('-swf2xml', LIBRARY / 'char.swf', xml_path)
        char_xml = ET.parse(xml_path).getroot()
        data = timeline(char_xml)
        assets = {}
        ffdec('-selectid', '21,27', '-select', '21:1,27:1', '-format', 'sprite:svg',
              '-ignorebackground', '-export', 'sprite', temp / 'char', LIBRARY / 'char.swf')
        for name, symbol in [('hand', 21), ('foot', 27)]:
            assets[name] = svg_asset(temp / f'char/DefineSprite_{symbol}/1.svg', name)
        ffdec('-selectid', '13,435,447,448,483,494,501', '-select', '13:1,435:1,20-33,61,447:1,448:1,483:3,6,494:1,501:1-3,15',
              '-format', 'sprite:svg', '-ignorebackground', '-export', 'sprite',
              temp / 'head', LIBRARY / 'avatar_head.swf')
        assets['headSkin'] = svg_asset(temp / 'head/DefineSprite_13/1.svg', 'head-skin', hidden=['red'])
        for name, frame in [('eyesSquint', 1), ('eyesCasual', 2), ('eyesOpen', 3), ('eyesCry', 15)]:
            assets[name] = svg_asset(temp / f'head/DefineSprite_501/{frame}.svg', name,
                                      hidden=['red', 'violet', 'overlay'])
        assets['eyeBase'] = svg_asset(temp / 'head/DefineSprite_501/1.svg', 'eye-base',
                                      hidden=['pupils', 'eyelids', 'violet'], hidden_symbols=[495])
        assets['eyeLids'] = svg_asset(temp / 'head/DefineSprite_494/1.svg', 'eye-lids', hidden=['red', 'overlay'])
        for name, cid in [('pupil1', 448), ('pupil2', 447)]:
            assets[name] = svg_asset(temp / f'head/DefineSprite_{cid}/1.svg', name)
        for name, frame in [('pupilsUp', 3), ('pupilsDown', 6)]:
            assets[name] = svg_asset(temp / f'head/DefineSprite_483/{frame}.svg', name, [-70, -40, 140, 90])
        ffdec('-selectid', '443,495,497', '-format', 'shape:svg', '-export', 'shape', temp / 'eye-shapes', LIBRARY / 'avatar_head.swf')
        assets['eyeOutline'] = svg_asset(temp / 'eye-shapes/495.svg', 'eye-outline')
        assets['eyeAngry'] = svg_asset(temp / 'eye-shapes/497.svg', 'eye-angry')
        mask = ET.parse(temp / 'eye-shapes/443.svg').getroot()
        data['face'] = {'maskPaths': [p.get('d') for p in mask.findall('.//s:path', NS)],
                        'eyesMatrix': [1, 0, 0, 1, -1, -18.6],
                        'pupilsMatrix': [1, 0, 0, 1, -15.65, 5.05],
                        'pupil1Matrix': [1, 0, 0, 1, 38.2, 0],
                        'pupil2Matrix': [1, 0, 0, 1, -21, .5],
                        'eyelidScale': [1, 1.0007782], 'eyelidX': .4,
                        'blinkFrames': [4, 5, 6, 7, 8],
                        'blinkLidY': [-48.5, -34, -34, -34, -34],
                        'mouthClips': {'laugh': [20, 26], 'ooh': [27, 33]}}
        for frame in [1, *range(20, 34), 61]:
            # The full source mouth bounds include all 532 costume expressions.
            assets[f'mouth{frame}'] = svg_asset(temp / f'head/DefineSprite_435/{frame}.svg', f'mouth-{frame}',
                                      [-100, -45, 200, 100])
        for name, source in [('body', sources[2]), ('hair', sources[3]),
                             ('shirt', sources[4]), ('pants', sources[5])]:
            ffdec('-select', '1', '-format', 'frame:svg', '-ignorebackground',
                  '-export', 'frame', temp / name, LIBRARY / source)
            assets[name] = svg_asset(temp / f'{name}/1.svg', name,
                                    [-110, -100, 220, 200] if name == 'hair' else [-60, -60, 120, 120],
                                    hidden=['bellyDots', 'underpants', 'undershirt'] if name == 'body' else [],
                                    recolor=['hair'] if name == 'hair' else [])
        data['assets'] = assets
        data['appearance'] = {'skinColor': SKIN, 'hairColor': HAIR, 'lineColor': '#cca37a',
                              'lineWidth': 4, 'hairFrame': 1, 'shirtFrame': 1,
                              'pantsFrame': 1, 'eyesFrame': 3, 'mouthFrame': 1, 'gender': 1}
        data['provenance'] = {
            'tool': char_xml.get('_generator'), 'spriteId': 464,
            'generation': 'Classic AS2', 'sources': [
                {'path': source, 'sha256': hashlib.sha256((LIBRARY / source).read_bytes()).hexdigest()}
                for source in sources],
            'conversion': 'Original SVG paths, source display-list matrices in pixels; original limb and spring formulas ported into TypeScript.',
            'limitations': ['One fixed appearance; costume animation is not included.',
                            'Ordinary movement face transitions, mouse pupils and idle blink are translated; conversational faces and costume effects remain pending.',
                            'Flash event ordering and spring motion need side-by-side verification.']}
        (OUT / 'classic-avatar.json').write_text(json.dumps(data, separators=(',', ':')) + '\n')
        print(f'Exported {len(assets)} SVG assets and {len(data["frames"])} original rig frames to {OUT}')


if __name__ == '__main__':
    main()
