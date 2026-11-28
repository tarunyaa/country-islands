#!/usr/bin/env python3
"""Build the source-only Early Poptropica room/quest inventory with FFDec 26.5.

This is an offline reference tool. It never changes SWFs, native runtime code,
profiles, or deployed files. Source interpretation is not gameplay observation.
"""
import argparse
import ast
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
from pathlib import Path
import re
import subprocess
import tempfile
import xml.etree.ElementTree as ET

PROJECT = Path(__file__).resolve().parents[1]
DEFAULT_LIBRARY = PROJECT / 'library/content/www.poptropica.com'
OUTPUT = PROJECT / 'docs/reference/early-source-map.json'
ITEM_LABELS = {1: 'Water Bucket', 2: 'Golden Egg', 3: 'Signal Flag',
               4: 'Glow Stick', 5: 'Jet Pack', 6: 'Prized Porker',
               1001: 'Early Poptropica Medallion'}


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def literal(value):
    if value == 'true':
        return True
    if value == 'false':
        return False
    if value in ('null', 'undefined'):
        return None
    try:
        return ast.literal_eval(value)
    except (ValueError, SyntaxError):
        return value


def assignment(text, name):
    match = re.search(r'(?<![\w.])' + re.escape(name) +
                      r'\s*=\s*(\[[^\n;]+\]|"(?:\\.|[^"\\])*"|-?[\d.]+|true|false|null|undefined)\s*;', text)
    return literal(match[1]) if match else None


def evidence(swf, scripts, file, text=None, token=None):
    text = file.read_text() if text is None else text
    lines = text.splitlines()
    found = next((i + 1 for i, line in enumerate(lines) if token and token in line), None)
    return {'swf': swf, 'script': str(file.relative_to(scripts)),
            'scriptSha256': sha(file), 'line': found or 1,
            'lineCount': len(lines)}


def matrix(tag):
    node = tag.find('matrix')
    if node is None:
        return {'a': 1.0, 'b': 0.0, 'c': 0.0, 'd': 1.0, 'tx': 0.0, 'ty': 0.0}
    return {key: float(node.get(field, default)) / divisor for key, field, default, divisor in (
        ('a', 'scaleX', '1', 1), ('b', 'rotateSkew0', '0', 1),
        ('c', 'rotateSkew1', '0', 1), ('d', 'scaleY', '1', 1),
        ('tx', 'translateX', '0', 20), ('ty', 'translateY', '0', 20))}


def point(m, x, y):
    return (m['a'] * x + m['c'] * y + m['tx'],
            m['b'] * x + m['d'] * y + m['ty'])


def transformed_bounds(bounds, m):
    points = [point(m, x, y) for x in (bounds['x'], bounds['x'] + bounds['width'])
              for y in (bounds['y'], bounds['y'] + bounds['height'])]
    xs, ys = zip(*points)
    return {key: round(value, 6) for key, value in
            {'x': min(xs), 'y': min(ys), 'width': max(xs) - min(xs),
             'height': max(ys) - min(ys)}.items()}


def union_bounds(rectangles):
    if not rectangles:
        return None
    x1 = min(r['x'] for r in rectangles)
    y1 = min(r['y'] for r in rectangles)
    x2 = max(r['x'] + r['width'] for r in rectangles)
    y2 = max(r['y'] + r['height'] for r in rectangles)
    return {'x': x1, 'y': y1, 'width': x2 - x1, 'height': y2 - y1}


def shape_bounds(tag):
    bounds = tag.find('shapeBounds')
    if bounds is None:
        return None
    return {'x': int(bounds.get('Xmin')) / 20, 'y': int(bounds.get('Ymin')) / 20,
            'width': (int(bounds.get('Xmax')) - int(bounds.get('Xmin'))) / 20,
            'height': (int(bounds.get('Ymax')) - int(bounds.get('Ymin'))) / 20}


def function_fragment(text, name):
    start = text.find('function ' + name + '(')
    if start < 0:
        return None
    # Bound at the next top-level function. References retain the whole source
    # file hash, so this excerpt is navigation assistance rather than a parser.
    next_function = re.search(r'^function \w+\(', text[start + 1:], re.M)
    end = start + 1 + next_function.start() if next_function else len(text)
    return text[start:end].rstrip()


def command(args, *values):
    result = subprocess.run([args.java, '-Djava.awt.headless=true', '-jar', args.ffdec,
                             *map(str, values)], text=True, capture_output=True)
    if result.returncode:
        raise RuntimeError(result.stdout + result.stderr)


def export_source(args, work, relative, xml=False, text=False):
    source = args.library / relative
    destination = work / relative.removesuffix('.swf')
    destination.mkdir(parents=True, exist_ok=True)
    command(args, '-export', 'script,text' if text else 'script', destination, source)
    if xml:
        command(args, '-swf2xml', source, destination / 'source.xml')
    return relative, destination


def source_record(library, relative, xml=None):
    path = library / relative
    record = {'path': relative, 'sha256': sha(path), 'bytes': path.stat().st_size}
    if xml is not None:
        record['frameRate'] = float(xml.get('frameRate'))
        record['swfVersion'] = int(xml.get('version'))
    return record


def parse_room(relative, export):
    scripts = export / 'scripts'
    files = sorted(scripts.rglob('*.as'))
    roots = [(f, f.read_text()) for f in files if f.name == 'DoAction.as']
    main_file, main_text = next((f, s) for f, s in roots
                                if assignment(s, 'roomName') is not None)
    scene_id = int(re.search(r'DefineSprite_(\d+)', str(main_file))[1])
    xml = ET.parse(export / 'source.xml').getroot()
    tags = xml.findall('./tags/item')
    symbols = {int(t.get('spriteId') or t.get('shapeId')): t for t in tags
               if t.get('spriteId') or t.get('shapeId')}
    timeline = symbols[scene_id]
    source_actions = {}
    for file, text in roots:
        match = re.match(r'DefineSprite_(\d+)', str(file.relative_to(scripts)))
        if match and '/frame_1/' in str(file):
            source_actions[int(match[1])] = (file, text)

    def bounds_for(symbol, visiting=()):
        if symbol not in symbols or symbol in visiting:
            return None
        tag = symbols[symbol]
        bounds = shape_bounds(tag)
        if bounds:
            return bounds
        rectangles = []
        # Union the authored display placements; this is intentionally NOT
        # claimed to be a Flash pixel hit mask, stroke/path, or active-frame box.
        for placed in tag.findall('./subTags/item'):
            child = placed.get('characterId')
            if child is not None:
                child_bounds = bounds_for(int(child), visiting + (symbol,))
                if child_bounds:
                    rectangles.append(transformed_bounds(child_bounds, matrix(placed)))
        return union_bounds(rectangles)

    room = {'id': Path(relative).stem.removeprefix('scene'),
            'displayName': assignment(main_text, 'roomName'), 'sceneSpriteId': scene_id,
            'roomNumber': assignment(main_text, 'roomNo'),
            'bounds': {key: assignment(main_text, key) for key in
                       ('leftLimit', 'rightLimit', 'upLimit', 'downLimit')},
            'baseGround': assignment(main_text, 'baseGround'),
            'gravity': assignment(main_text, 'gravity'),
            'evidence': evidence(relative, scripts, main_file, main_text, 'roomName'),
            'mainScriptCode': main_text,
            'exits': [], 'collisionInstances': [], 'placedItems': [],
            'scriptedInteractions': [], 'travelInteractions': [],
            'stateCalls': [], 'npcCreationCalls': []}

    for placed in timeline.findall('./subTags/item'):
        if placed.get('characterId') is None:
            continue
        symbol, depth = int(placed.get('characterId')), int(placed.get('depth'))
        clip_files = sorted(main_file.parent.glob('PlaceObject*_' + str(depth) + '/*.as'))
        clip_text = '\n'.join(f.read_text() for f in clip_files)
        action_file, action_text = source_actions.get(symbol, (None, ''))
        m = matrix(placed)
        local_bounds = bounds_for(symbol)
        data = {'depth': depth, 'symbolId': symbol, 'name': placed.get('name'),
                'matrix': m, 'localDisplayBounds': local_bounds,
                'worldDisplayBounds': transformed_bounds(local_bounds, m) if local_bounds else None,
                'evidence': [evidence(relative, scripts, f) for f in clip_files]}
        if action_file:
            data['evidence'].append(evidence(relative, scripts, action_file))
        route = assignment(clip_text, 'desc')
        if isinstance(route, list):
            room['exits'].append({**data, 'destination': route[0],
                                  'spawn': {'x': route[1], 'y': route[2]},
                                  'label': assignment(clip_text, 'labelText'),
                                  'angle': assignment(clip_text, 'angle'),
                                  'scale': assignment(clip_text, 'scale'),
                                  'multiplayerRoom': assignment(clip_text, 'MMORoom') is True,
                                  'adLeftExit': assignment(clip_text, 'leftExit'),
                                  'adRightExit': assignment(clip_text, 'rightExit')})
        elif route in ('leftAd', 'rightAd'):
            room['exits'].append({**data, 'destination': None, 'spawn': None,
                                  'savedRouteKey': 'leftExit' if route == 'leftAd' else 'rightExit',
                                  'label': assignment(clip_text, 'labelText'),
                                  'angle': assignment(clip_text, 'angle'),
                                  'scale': assignment(clip_text, 'scale')})
        if 'travelmap.swf' in action_text:
            room['travelInteractions'].append({**data, 'label': assignment(clip_text, 'labelText'),
                                               'code': action_text,
                                               'behavior': 'click target, wait within 40 units in both axes with zero horizontal/vertical speed, open travelmap.swf'})
        func = assignment(action_text, 'funcName')
        if func is not None:
            collision = {**data, 'handler': func,
                         'parameters': {key: assignment(clip_text, key) if assignment(clip_text, key) is not None
                                        else assignment(action_text, key) for key in
                                        ('base', 'friction', 'hitSpin', 'hitVSpeed', 'hitSpeed',
                                         'comicSound', 'speed', 'accel', 'left', 'right',
                                         'xPos', 'yPos', 'offset', 'num')}}
            collision['parameters'] = {k: v for k, v in collision['parameters'].items() if v is not None}
            room['collisionInstances'].append(collision)
            item = assignment(action_text, 'item')
            if func == 'itemHit' and item is not None:
                room['placedItems'].append({**data, 'itemId': item,
                                           'guideLabel': ITEM_LABELS.get(item),
                                           'labelStatus': 'guide label; compare actual card text'})
        if any(key in clip_text for key in ('talkyText', 'runFinish', 'finishText', 'completeEvent')):
            interaction = {**data, 'itemId': assignment(clip_text, 'itemNum'),
                           'code': clip_text,
                           'dialogue': {k: assignment(clip_text, k) for k in
                                        ('talkyText', 'finishText', 'finishText2')},
                           'completeEvents': re.findall(r'completeEvent\("([^"\n]+)"', clip_text),
                           'deleteItems': [int(v) for v in re.findall(r'deleteItem\((\d+)\)', clip_text)]}
            room['scriptedInteractions'].append(interaction)

    # Only main-scene code and its direct instance clip scripts establish room
    # state. Embedded reusable character classes may contain unrelated items.
    scoped_files = [main_file] + sorted(main_file.parent.glob('PlaceObject*/*.as'))
    for file in scoped_files:
        text = file.read_text()
        for match in re.finditer(r'\b(checkItem|getItem|deleteItem|checkEvent|completeEvent)\(("[^"\n]+"|\d+)\)', text):
            room['stateCalls'].append({'operation': match[1], 'argument': literal(match[2]),
                                       'evidence': evidence(relative, scripts, file, text, match[0])})
        for line in text.splitlines():
            if '.createNPC(' in line or '.createBackPlayer(' in line:
                room['npcCreationCalls'].append({'code': line.strip(),
                                                 'evidence': evidence(relative, scripts, file, text, line.strip())})
    return room, xml


def build(args, work):
    room_sources = sorted(str(p.relative_to(args.library)) for p in
                          (args.library / 'scenes/islandEarly').glob('*.swf'))
    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(lambda relative: export_source(args, work, relative, xml=True), room_sources))
    rooms, sources = [], []
    for relative, exported in results:
        room, xml = parse_room(relative, exported)
        rooms.append(room)
        sources.append(source_record(args.library, relative, xml))

    rules = []
    rule_functions = {'char.swf': ['climbHit', 'climbOff', 'climbTopHit', 'climb', 'climbDown',
                                    'clickClipTarget', 'exitRoom', 'exitRoomInternal',
                                    'groundHit', 'platformHit', 'wallHit', 'exitHit', 'itemHit',
                                    'enemyHit', 'swimHit', 'windColumnHit'],
                      'gameplay.swf': ['setExitClick', 'setBlimpClick', 'exitClickRollOver']}
    for relative, functions in rule_functions.items():
        _, exported = export_source(args, work, relative)
        source = exported / 'scripts/frame_1/DoAction.as'
        text = source.read_text()
        sources.append(source_record(args.library, relative))
        for name in functions:
            fragment = function_fragment(text, name)
            if fragment is None:
                raise ValueError('Missing source function: ' + relative + '/' + name)
            rules.append({'function': name, 'code': fragment,
                          'evidence': evidence(relative, exported / 'scripts', source, text, 'function ' + name + '(')})
        if relative == 'char.swf':
            avatar = next((exported / 'scripts').glob('DefineSprite_464*/frame_1/DoAction.as'))
            text = avatar.read_text()
            for name in ('checkItem', 'getItem', 'deleteItem', 'hideObtainedItems', 'checkEvent', 'completeEvent'):
                rules.append({'function': 'avatar.' + name, 'code': function_fragment(text, name),
                              'evidence': evidence(relative, exported / 'scripts', avatar, text, 'function ' + name + '(')})

    cards = []
    for item, label in ITEM_LABELS.items():
        relative = 'items/item' + str(item) + '.swf'
        _, exported = export_source(args, work, relative, text=True)
        sources.append(source_record(args.library, relative))
        cards.append({'itemId': item, 'guideLabel': label,
                      'exportedTexts': [{'file': str(f.relative_to(exported)), 'sha256': sha(f),
                                         'text': f.read_text()} for f in sorted((exported / 'texts').rglob('*')) if f.is_file()],
                      'scriptActions': [{'code': f.read_text(),
                                         'evidence': evidence(relative, exported / 'scripts', f)}
                                        for f in sorted((exported / 'scripts').rglob('*.as'))],
                      'scriptScopeNote': 'Embedded script inventory. Determine active display-list instances before assuming an embedded script executes.'})
    config = 'framework/data/config.xml'
    sources.append(source_record(args.library, config))
    identifiers = json.loads((PROJECT / 'docs/reference/library-identifiers.json').read_text())
    graph = []
    for room in rooms:
        for exit in room['exits']:
            if exit.get('savedRouteKey'):
                continue
            onward = (exit['adRightExit'] if exit['label'] == 'GO RIGHT' else exit['adLeftExit']) if exit['destination'].startswith('Ad') else None
            graph.append({'from': room['id'], 'exitDepth': exit['depth'],
                          'to': onward[0] if onward else exit['destination'],
                          'spawn': {'x': onward[1], 'y': onward[2]} if onward else exit['spawn'],
                          'throughAdScene': exit['destination'] if onward else None,
                          'label': exit['label'], 'multiplayerRoom': exit['multiplayerRoom']})
    return {'schemaVersion': 1, 'status': 'source-derived; not gameplay-observed',
            'recordedOn': '2026-11-26', 'sourceArchive': identifiers['archive'],
            'tool': {'name': 'JPEXS FFDec', 'version': '26.5.0', 'jarSha256': sha(Path(args.ffdec)),
                     'generator': 'tools/reference-early-map.py'},
            'island': identifiers['island'], 'sources': sources,
            'geometryCaveat': 'Display bounds are transformed authored bounds, not Flash pixel-hit masks. All-frame sprite bounds can include inactive artwork. Inspect the collision handler and active timeline before using as native physics.',
            'roomGraph': graph, 'rooms': rooms, 'itemCards': cards, 'sourceFunctions': rules,
            'verification': {'gameplayObservedByThisTool': False,
                             'normalControlsQuestCompletion': 'pending coordinator playthrough',
                             'nativeParity': 'not established',
                             'saveBehavior': 'source callbacks mapped; runtime persistence still requires observation'}}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--java', required=True)
    parser.add_argument('--ffdec', required=True)
    parser.add_argument('--library', type=Path, default=DEFAULT_LIBRARY)
    parser.add_argument('--work-dir', type=Path)
    parser.add_argument('--output', type=Path, default=OUTPUT)
    parser.add_argument('--check', action='store_true', help='re-export and compare with the saved JSON')
    args = parser.parse_args()
    if args.work_dir:
        args.work_dir.mkdir(parents=True, exist_ok=True)
        data = build(args, args.work_dir)
    else:
        with tempfile.TemporaryDirectory(prefix='early-source-map-') as temp:
            data = build(args, Path(temp))
    validate_map(data)
    generated = json.dumps(data, indent=2, ensure_ascii=False) + '\n'
    if args.check:
        if args.output.read_text() != generated:
            raise SystemExit('Source map differs after re-export.')
        print('Source map reproduced byte for byte.')
    else:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(generated)
    room_count = len(data['rooms'])
    exits = sum(len(r['exits']) for r in data['rooms'])
    items = sum(len(r['placedItems']) for r in data['rooms'])
    print(f'{room_count} rooms, {exits} exit placements, {items} placed pickups; source evidence only.')


def validate_map(data):
    """Guard against concrete source-discovery mistakes, not gameplay parity."""
    rooms = {r['id']: r for r in data['rooms']}
    assert len(rooms) == 15, 'Expected the selected archive\'s 15 Early scene files.'
    assert all(e['from'] in rooms and e['to'] in rooms for e in data['roomGraph'])
    placements = [(item['itemId'], room['id']) for room in data['rooms'] for item in room['placedItems']]
    assert sorted(placements) == sorted([(1, 'Garden'), (2, 'Dark'), (3, 'City2'),
                                         (4, 'Balance'), (5, 'Graveyard'), (6, 'Pit')]), \
        'Do not confuse unplaced library item definitions with actual pickups.'
    collisions = rooms['City2']['collisionInstances']
    assert sum(c['handler'] == 'wallHit' for c in collisions) == 4
    ropes = [c for c in collisions if c['handler'] == 'climbHit']
    assert len(ropes) == 1 and ropes[0]['depth'] == 1246
    assert abs(ropes[0]['matrix']['tx'] - 794.8) < .0001
    assert abs(ropes[0]['worldDisplayBounds']['height'] - 418.2251) < .0001
    assert len(rooms['City2']['travelInteractions']) == 2
    assert {(e['to'], e['label']) for e in data['roomGraph'] if e['from'] == 'City2'} >= \
        {('Jamestown', 'GO RIGHT'), ('City', 'GO LEFT'), ('Pit', 'GO DOWN')}
    events = {c['argument'] for c in rooms['Jamestown']['stateCalls'] if c['operation'] == 'completeEvent'}
    assert events == {'returnPig', 'returnBucket', 'returnFlag'}
    assert any(c['operation'] == 'checkItem' and c['argument'] == 1001 for c in rooms['Jamestown']['stateCalls'])
    assert 'item = 1001;' in rooms['Jamestown']['mainScriptCode']
    assert 'char.avatar.getItem(item);' in rooms['Jamestown']['mainScriptCode']
    assert all(card['exportedTexts'] for card in data['itemCards'])


if __name__ == '__main__':
    main()
