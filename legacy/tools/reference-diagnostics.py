#!/usr/bin/env python3
"""Build isolated, opt-in AS2 movement probes; never overlay the baseline.

Requires trusted local Java + JPEXS FFDec 26.5.0. Outputs char.swf,
gameplay.swf and manifest.json only into an explicit diagnostic directory.
"""
import argparse
import hashlib
import json
from pathlib import Path
import re
import struct
import subprocess
import tempfile
import zlib

ROOT = Path(__file__).resolve().parents[1]
LIBRARY = ROOT / 'library/content/www.poptropica.com'
CHAR_ORIGIN = 'cc47d6e30387483ee2d0b7b5f8e9333b517ec263934b4cf7858e5f0f63058ffa'
CHAR_BASE = 'def979af717e0ff1887fb0b3ca929a5fba89ecc10ca7340d1deea3e2926b9064'
GAMEPLAY_ORIGIN = 'f9b25b92c5b839d140c8fe98fe1a318b446129af0736db2ceeb8f0d2499bd583'
SCHEMA = 'classic-source-diagnostics/v1'
SAMPLE_SCHEMA = 'classic-source-tick/v1'
CALLBACK = 'ClassicSourceSampleV1'
ENABLE_CALLBACK = 'ClassicSourceDiagnosticsEnabledV1'
EMITTER = '__classicSourceEmitV1'
TICK = '__classicSourceTickV1'
SEQUENCE = '__classicSourceSequenceV1'
FLAG = 'classic_source_diagnostics'
ENABLED = '__classicSourceEnabledV1'

# Read gameplay fields only. No SharedObjects, account fields, inventory, quest
# mutation, random calls, wall-clock APIs, or JavaScript-to-AS callbacks.
FIELDS = {
    'island': '_root.island', 'scene': '_root.desc', 'actorPath': 'this._target',
    'x': 'this._x', 'y': 'this._y', 'speed': 'this.speed', 'vSpeed': 'this.vSpeed',
    'accel': 'this.accel', 'maxSpeed': 'this.maxSpeed', 'ground': 'this.ground',
    'drag': 'this.drag', 'rotation': 'this.avatar._rotation', 'xScale': 'this._xscale',
    'avatarRotation': 'this.avatar._rotation', 'speedFactor': 'this.speedFactor',
    'highAccel': 'this.highAccel', 'lowAccel': 'this.lowAccel', 'baseDrag': 'this.baseDrag',
    'gravityOffset': 'this.gravityOffset', 'walkMaxSpeed': 'this.walkMaxSpeed',
    'runMaxSpeed': 'this.runMaxSpeed', 'climbSpeed': 'this.climbSpeed',
    'charState': 'this.charState', 'avatarFrame': 'this.avatar._currentframe',
    'jumping': 'this.jumping', 'dropping': 'this.dropping', 'climbing': 'this.climbing',
    'canClimb': 'this.canClimb', 'rolling': 'this.rolling', 'hurting': 'this.hurting',
    'ducking': 'this.ducking',
    'flying': 'this.flying', 'airControl': 'this.airControl', 'spin': 'this.spin',
    'canDrop': 'this.canDrop', 'climbBase': 'this.climbBase', 'canRun': 'this.canRun',
    'npc': 'this.npc', 'isCreature': 'this.isCreature', 'isRobot': 'this.isRobot',
    'foreigner': 'this.foreigner', 'swimming': 'this.swimming', 'soaring': 'this.soaring',
    'gliding': 'this.gliding', 'animationFrameSuffix': 'this.animationFrameSuffix',
    'mouseFollow': 'this.mouseFollow', 'mouseWorldX': 'this._parent._xmouse',
    'mouseWorldY': 'this._parent._ymouse', 'mouseX': 'this.mouseX', 'mouseY': 'this.mouseY',
    'leftIsDown': 'this.leftIsDown', 'rightIsDown': 'this.rightIsDown',
    'upIsDown': 'this.upIsDown', 'downIsDown': 'this.downIsDown',
    'pointerRotation': '_root.pointer.directional._rotation',
    'targetHor': 'this.targetHor', 'targetVer': 'this.targetVer',
    'currentHitName': 'this.currentHit._name', 'currentHitX': 'this.currentHit._x',
    'currentHitY': 'this.currentHit._y', 'currentHitRotation': 'this.currentHit._rotation',
    'currentHitSpeed': 'this.currentHit.speed', 'currentHitFriction': 'this.currentHit.friction',
    'currentSpecialHitName': 'this.currentSpecialHit._name',
    'currentSpecialHitX': 'this.currentSpecialHit._x',
    'currentSpecialHitY': 'this.currentSpecialHit._y',
    'currentSpecialHitRotation': 'this.currentSpecialHit._rotation',
    'currentSpecialHitBase': 'this.currentSpecialHit.base',
    'currentWallHitName': 'this.currentWallHit._name',
    'pushLeft': 'this.pushLeft', 'pushRight': 'this.pushRight',
    'cameraX': '_root.camera._x', 'cameraY': '_root.camera._y',
    'pausedGame': 'this._parent.pausedGame', 'useTargetControl': 'this._parent.useTargetControl',
}


def digest(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def push(value):
    return 'Push ' + json.dumps(value, ensure_ascii=False)


def read_path(path):
    first, *rest = path.split('.')
    lines = [push(first), 'GetVariable']
    for member in rest:
        lines.extend((push(member), 'GetMember'))
    return '\n'.join(lines)


def read_nullable_path(path, number):
    """Keep every payload key when EI/JSON transports an AS2 undefined value."""
    label = 'diag_value_' + str(number)
    return '\n'.join((read_path(path), 'PushDuplicate', 'Push undefined', 'StrictEquals',
                      'Not', 'If ' + label, 'Pop', 'Push null', label + ':'))


def call_probe(phase, receiver='this'):
    return '\n'.join((push(phase), 'Push 1', read_path(receiver), push(EMITTER), 'CallMethod', 'Pop'))


def init_counter(receiver, name, label):
    return '\n'.join((read_path(receiver + '.' + name), 'Push undefined', 'Equals2', 'Not',
                      'If ' + label, read_path(receiver), push(name) + ', 0', 'SetMember', label + ':'))


def increment_counter(receiver, name):
    return '\n'.join((read_path(receiver), push(name), read_path(receiver + '.' + name),
                      'Push 1', 'Add2', 'SetMember'))


def emitter_pcode():
    lines = [f'DefineFunction "{EMITTER}", 1, "phase" {{',
             read_path('_root.camera.scene.char'), read_path('this'), 'StrictEquals', 'Not', 'If diag_end',
             read_path('flash.external.ExternalInterface.available'), 'Not', 'If diag_end',
             read_path('this.' + ENABLED), 'Push undefined', 'StrictEquals', 'Not', 'If diag_gate_cached',
             read_path('this'), push(ENABLED), push(ENABLE_CALLBACK) + ', 1',
             read_path('flash.external.ExternalInterface'), 'Push "call"', 'CallMethod',
             'Push true', 'StrictEquals', 'SetMember', 'diag_gate_cached:',
             read_path('this.' + ENABLED), 'Not', 'If diag_end',
             init_counter('_root', SEQUENCE, 'diag_has_seq'),
             init_counter('this', TICK, 'diag_has_tick'),
             'Push "phase"', 'GetVariable', 'Push "pre"', 'Equals2', 'Not', 'If diag_after_tick',
             increment_counter('this', TICK), 'diag_after_tick:',
             increment_counter('_root', SEQUENCE)]
    for key, value in [('schema', SAMPLE_SCHEMA)]:
        lines.extend((push(key), push(value)))
    for key, path in [('seq', '_root.' + SEQUENCE), ('tick', 'this.' + TICK)]:
        lines.extend((push(key), read_path(path)))
    lines.extend(('Push "phase", "phase"', 'GetVariable'))
    for number, (key, path) in enumerate(FIELDS.items()):
        lines.extend((push(key), read_nullable_path(path, number)))
    lines.extend((f'Push {len(FIELDS) + 4}', 'InitObject', push(CALLBACK) + ', 2',
                  read_path('flash.external.ExternalInterface'), 'Push "call"', 'CallMethod', 'Pop',
                  'diag_end:Push undefined', 'Return', '}'))
    return '\n'.join(lines)


def patch_frame8(original):
    start = 'DefineFunction "", 0 {\n'
    motion = 'Push 0.0, "playerMovement"\nCallFunction\nPop'
    collision = 'Push 0.0, "hitTests"\nCallFunction\nPop'
    if original.count(start) != 1 or original.count(motion) != 1 or original.count(collision) != 1:
        raise ValueError('Unexpected frame8 instructions; refusing a guessed patch.')
    if EMITTER in original:
        raise ValueError('Input is already instrumented.')
    result = original.replace(start, start + call_probe('pre') + '\n', 1)
    result = result.replace(motion, motion + '\n' + call_probe('post-movement'), 1)
    # The original branch target is after the function body. Insert the probe
    # there, rather than only inside the conditional hitTests branch.
    boundary = '\n}\nloc00d3:SetVariable'
    if result.count(boundary) != 1:
        raise ValueError('Unexpected frame8 function end label.')
    result = result.replace(boundary, '\nloc00d3:' + call_probe('post-hits') + '\n}\nSetVariable', 1)
    return emitter_pcode() + '\n' + result


def patch_jump(original):
    jump = 'Push 0.0, "_parent"\nGetVariable\nPush "jump"\nCallMethod\nPop'
    if original.strip() != jump:
        raise ValueError('Unexpected original takeoff callback.')
    return call_probe('avatar-jump-before', '_parent') + '\n' + jump + '\n' + call_probe('avatar-jump-after', '_parent') + '\n'


def patch_pan(original):
    match = re.search(r'^DefineFunction2 "pan",[^\n]*\{\n', original, re.M)
    if match is None or len(re.findall(r'^DefineFunction2 "pan",', original, re.M)) != 1:
        raise ValueError('Expected one ordinary camera pan function.')
    end = original.index('\n}', match.end())
    before = call_probe('camera-pre', '_root.camera.scene.char')
    after = call_probe('camera-post', '_root.camera.scene.char')
    return original[:match.end()] + before + '\n' + original[match.end():end] + '\n' + after + original[end:]


def parse_tags(data):
    position, tags = 0, []
    while position < len(data):
        if position + 2 > len(data):
            raise ValueError('Truncated tag header.')
        value = struct.unpack_from('<H', data, position)[0]
        position += 2
        code, size = value >> 6, value & 63
        if size == 63:
            size = struct.unpack_from('<I', data, position)[0]
            position += 4
        if position + size > len(data):
            raise ValueError('Truncated tag body.')
        tags.append((code, data[position:position + size]))
        position += size
        if code == 0:
            if position != len(data):
                raise ValueError('Unexpected data following End tag.')
            break
    return tags


def swf_parts(path):
    data = Path(path).read_bytes()
    if data[:3] == b'CWS':
        body = zlib.decompress(data[8:])
    elif data[:3] == b'FWS':
        body = data[8:]
    else:
        raise ValueError('Unsupported SWF compression.')
    if struct.unpack_from('<I', data, 4)[0] != len(body) + 8:
        raise ValueError('SWF length mismatch.')
    header_length = ((body[0] >> 3) * 4 + 5 + 7) // 8 + 4
    return data[3], body[:header_length], parse_tags(body[header_length:])


def action_paths(tags, prefix=''):
    frame, result = 1, {}
    for index, (code, body) in enumerate(tags):
        if code == 12:
            key = prefix + '/frame_' + str(frame) + '/DoAction'
            if key in result:
                raise ValueError('Multiple DoAction tags require an explicit source path.')
            result[key] = (index, body)
        if code == 1:
            frame += 1
        if code == 39:
            sprite = struct.unpack_from('<H', body, 0)[0]
            result.update(action_paths(parse_tags(body[4:]), prefix + '/DefineSprite_' + str(sprite)))
    return result


def verify_structure(before, after, expected_paths):
    old_version, old_header, old_tags = swf_parts(before)
    new_version, new_header, new_tags = swf_parts(after)
    if old_version != new_version or old_header != new_header:
        raise ValueError('SWF stage/timing/version header changed.')
    changed = []

    def compare(old, new, prefix=''):
        if len(old) != len(new):
            raise ValueError('SWF tag count changed at ' + prefix)
        frame = 1
        for (old_code, old_body), (new_code, new_body) in zip(old, new):
            if old_code != new_code:
                raise ValueError('SWF tag type/order changed.')
            if old_body != new_body:
                if old_code == 12:
                    changed.append(prefix + '/frame_' + str(frame) + '/DoAction')
                elif old_code == 39:
                    if old_body[:4] != new_body[:4]:
                        raise ValueError('Sprite identity/frame count changed.')
                    sprite = struct.unpack_from('<H', old_body, 0)[0]
                    compare(parse_tags(old_body[4:]), parse_tags(new_body[4:]), prefix + '/DefineSprite_' + str(sprite))
                else:
                    raise ValueError('Nondiagnostic tag changed: ' + str(old_code))
            if old_code == 1:
                frame += 1

    compare(old_tags, new_tags)
    if sorted(changed) != sorted(expected_paths):
        raise ValueError('Unexpected action changes: ' + repr(changed))
    return {'changedActionPaths': sorted(changed), 'allOtherTagBodiesUnchanged': True,
            'stageAndTimingUnchanged': True, 'topLevelTagCount': len(old_tags)}


def output_directory(value):
    target = Path(value).resolve()
    if target == ROOT:
        raise ValueError('Use a separate diagnostic output directory, not the project root.')
    for forbidden in (ROOT / 'library', ROOT / 'compat', ROOT / 'dist', ROOT / 'src', ROOT / 'ruffle'):
        if target == forbidden or forbidden in target.parents:
            raise ValueError('Diagnostics output must not overlay the baseline: ' + str(forbidden))
    return target


def run(args, *values):
    result = subprocess.run([args.java, '-Djava.awt.headless=true', '-jar', args.ffdec,
                             *map(str, values)], capture_output=True, text=True)
    if result.returncode:
        raise RuntimeError(result.stdout + result.stderr)


def create(args):
    target = output_directory(args.output_dir)
    char_original = LIBRARY / 'char.swf'
    char_base = ROOT / 'compat/char.swf'
    gameplay = LIBRARY / 'gameplay.swf'
    manifest = json.loads((ROOT / 'compat/char.manifest.json').read_text())
    if digest(char_original) != CHAR_ORIGIN or digest(char_base) != CHAR_BASE or digest(gameplay) != GAMEPLAY_ORIGIN:
        raise ValueError('Pinned source/base hash differs; refusing diagnostic conversion.')
    if manifest['sourceSha256'] != CHAR_ORIGIN or manifest['sha256'] != CHAR_BASE:
        raise ValueError('Navigation compatibility source chain differs.')
    target.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='classic-source-diagnostics-') as temp:
        temp = Path(temp)
        run(args, '-format', 'script:pcode', '-export', 'script', temp / 'char-before', char_base)
        run(args, '-format', 'script:pcode', '-export', 'script', temp / 'gameplay-before', gameplay)
        edits = {
            '/frame_8/DoAction': patch_frame8,
            '/DefineSprite_464/frame_106/DoAction': patch_jump,
            '/DefineSprite_464/frame_150/DoAction': patch_jump,
        }
        char_arguments = []
        for name, patch in edits.items():
            source = temp / 'char-before/scripts' / (name.lstrip('/') + '.pcode')
            patched = temp / (name.strip('/').replace('/', '-') + '.pcode')
            patched.write_text(patch(source.read_text()))
            char_arguments.extend((name, patched))
        char_out = temp / 'char.swf'
        run(args, '-replace', char_base, char_out, *char_arguments)
        pan = temp / 'gameplay-before/scripts/frame_1/DoAction.pcode'
        pan_patch = temp / 'camera.pcode'
        pan_patch.write_text(patch_pan(pan.read_text()))
        gameplay_out = temp / 'gameplay.swf'
        run(args, '-replace', gameplay, gameplay_out, '/frame_1/DoAction', pan_patch)
        structure = [verify_structure(char_base, char_out, edits),
                     verify_structure(gameplay, gameplay_out, ['/frame_1/DoAction'])]
        # Independent decompilation catches malformed stack/call assembly.
        run(args, '-export', 'script', temp / 'char-check', char_out)
        run(args, '-export', 'script', temp / 'gameplay-check', gameplay_out)
        char_check = (temp / 'char-check/scripts/frame_8/DoAction.as').read_text()
        if CALLBACK not in char_check or SAMPLE_SCHEMA not in char_check or 'playerMovement();' not in char_check or 'hitTests();' not in char_check:
            raise ValueError('Diagnostic emitter/frame handler did not independently decompile.')
        for frame in (106, 150):
            checked = (temp / f'char-check/scripts/DefineSprite_464/frame_{frame}/DoAction.as').read_text()
            if checked.count('_parent.jump();') != 1 or 'avatar-jump-before' not in checked or 'avatar-jump-after' not in checked:
                raise ValueError('Jump callback changed unexpectedly.')
        camera_check = (temp / 'gameplay-check/scripts/frame_1/DoAction.as').read_text()
        if 'camera-pre' not in camera_check or 'camera-post' not in camera_check:
            raise ValueError('Camera probes did not independently decompile.')
        for original, expected in ((char_original, CHAR_ORIGIN), (char_base, CHAR_BASE), (gameplay, GAMEPLAY_ORIGIN)):
            if digest(original) != expected:
                raise ValueError('An input changed during diagnostic export.')
        outputs = {}
        for name, path, origin, base in [('char', char_out, CHAR_ORIGIN, CHAR_BASE),
                                         ('gameplay', gameplay_out, GAMEPLAY_ORIGIN, GAMEPLAY_ORIGIN)]:
            (target / (name + '.swf')).write_bytes(path.read_bytes())
            outputs[name] = {'file': name + '.swf', 'sha256': digest(path),
                             'originSha256': origin, 'baseSha256': base}
        if args.keep_exports:
            for label, folder in [('char', temp / 'char-check'), ('gameplay', temp / 'gameplay-check')]:
                for file in folder.rglob('*.as'):
                    relative = file.relative_to(folder)
                    destination = target / 'decompiled' / label / relative
                    destination.parent.mkdir(parents=True, exist_ok=True)
                    destination.write_bytes(file.read_bytes())
    result = {'schema': SCHEMA, 'diagnosticOnly': True, 'callback': CALLBACK,
              'enableFlashvar': {'name': FLAG, 'value': '1'},
              'enableCallback': {'name': ENABLE_CALLBACK, 'requiredReturn': True, 'cachedPerPlayerInstance': True},
              'enableNote': 'The loader flashvar is a marker only: gameplay has _lockroot. A read-only local-host handshake returning exactly true is required before any sample is emitted.',
              'sampleSchema': SAMPLE_SCHEMA, 'sampleFields': ['schema', 'seq', 'tick', 'phase', *FIELDS],
              'undefinedValues': 'null',
              'phases': ['pre', 'post-movement', 'post-hits', 'avatar-jump-before', 'avatar-jump-after', 'camera-pre', 'camera-post'],
              'outputs': outputs,
              'sources': [{'file': 'library/content/www.poptropica.com/char.swf', 'sha256': CHAR_ORIGIN},
                          {'file': 'compat/char.swf', 'sha256': CHAR_BASE},
                          {'file': 'library/content/www.poptropica.com/gameplay.swf', 'sha256': GAMEPLAY_ORIGIN}],
              'sourceArchive': manifest['sourceArchive'],
              'tool': {'name': 'JPEXS FFDec', 'version': '26.5.0', 'jarSha256': digest(args.ffdec),
                       'generator': 'tools/reference-diagnostics.py'},
              'structuralValidation': structure,
              'navigationCompatibilityRetained': True,
              'runtimeValidation': 'pending; derived probes are not an original Flash fidelity claim',
              'sideEffects': 'Adds only diagnostic function/counter names and observation calls. JavaScript sink must remain read-only. Instrumentation can affect wall-clock performance.'}
    (target / 'manifest.json').write_text(json.dumps(result, indent=2) + '\n')
    print(json.dumps({'outputDirectory': str(target), 'outputs': outputs, 'runtimeValidation': result['runtimeValidation']}, indent=2))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--java', default='/private/tmp/poptropica-jre/jdk-21.0.13.1+2-jre/Contents/Home/bin/java')
    parser.add_argument('--ffdec', default='/private/tmp/poptropica-ffdec/ffdec.jar')
    parser.add_argument('--output-dir', required=True)
    parser.add_argument('--keep-exports', action='store_true')
    create(parser.parse_args())


if __name__ == '__main__':
    main()
