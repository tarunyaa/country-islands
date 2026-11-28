"""Offline diagnostic patch guardrails. No browser, saves, or Java required."""
import importlib.util
from pathlib import Path
import struct
import tempfile
import unittest

SPEC = importlib.util.spec_from_file_location('reference_diagnostics', Path(__file__).resolve().parents[1] / 'tools/reference-diagnostics.py')
DIAG = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(DIAG)

FRAME8 = '''ConstantPool "npc", "checkHits", "baseGround", "this", "_y", "onEnterFrame", "playerMovement", "following", "hitTests"
Push "npc"
GetVariable
PushDuplicate
Not
If loc006a
Pop
Push "checkHits"
GetVariable
Not
loc006a:Not
If loc007f
Push "baseGround", "this"
GetVariable
Push "_y"
GetMember
SetVariable
loc007f:Push "onEnterFrame"
DefineFunction "", 0 {
Push 0.0, "playerMovement"
CallFunction
Pop
Push "npc"
GetVariable
Not
PushDuplicate
If loc00b0
Pop
Push "following"
GetVariable
loc00b0:PushDuplicate
If loc00bd
Pop
Push "checkHits"
GetVariable
loc00bd:Not
If loc00d3
Push 0.0, "hitTests"
CallFunction
Pop
}
loc00d3:SetVariable
'''


def tag(code, body=b''):
    if len(body) < 63:
        return struct.pack('<H', code << 6 | len(body)) + body
    return struct.pack('<HI', code << 6 | 63, len(body)) + body


def swf(path, tags):
    header = b'\x08\x00' + struct.pack('<HH', 31 << 8, 8)
    body = header + b''.join(tags) + tag(0)
    path.write_bytes(b'FWS\x08' + struct.pack('<I', len(body) + 8) + body)


class DiagnosticTests(unittest.TestCase):
    def test_probe_contract_is_flat_movement_only(self):
        for field in ('jumping', 'mouseFollow', 'speedFactor', 'avatarRotation', 'canDrop',
                      'currentHitX', 'currentSpecialHitBase', 'cameraX'):
            self.assertIn(field, DIAG.FIELDS)
        for path in DIAG.FIELDS.values():
            self.assertNotIn('FunBrain', path)
            self.assertNotIn('password', path)
            self.assertNotIn('login', path)
            self.assertNotIn('inventory', path)

    def test_opt_in_and_actor_filter_precede_observation(self):
        code = DIAG.emitter_pcode()
        self.assertLess(code.index('ClassicSourceDiagnosticsEnabledV1'), code.index('InitObject'))
        self.assertLess(code.index('StrictEquals'), code.index('InitObject'))
        self.assertNotIn('RandomNumber', code)
        self.assertNotIn('GetTime', code)
        self.assertEqual(code.count('InitObject'), 1)
        self.assertIn(f'Push {len(DIAG.FIELDS) + 4}\nInitObject', code)

    def test_missing_values_are_explicit_null_only_in_payload(self):
        code = DIAG.read_nullable_path('this.currentHit._name', 7)
        self.assertIn('Push undefined\nStrictEquals', code)
        self.assertIn('Pop\nPush null', code)
        self.assertNotIn('SetVariable', code)
        self.assertNotIn('SetMember', code)

    def test_frame_handler_keeps_original_motion_and_collision_calls(self):
        patched = DIAG.patch_frame8(FRAME8)
        self.assertEqual(patched.count('Push 0.0, "playerMovement"\nCallFunction\nPop'), 1)
        self.assertEqual(patched.count('Push 0.0, "hitTests"\nCallFunction\nPop'), 1)
        self.assertIn('loc00d3:Push "post-hits"', patched)
        self.assertLess(patched.index('Push "pre"\n'), patched.index('Push 0.0, "playerMovement"'))
        self.assertLess(patched.index('Push "post-movement"\n'), patched.index('Push 0.0, "hitTests"'))

    def test_unrecognized_frame_handler_fails_closed(self):
        with self.assertRaises(ValueError):
            DIAG.patch_frame8(FRAME8.replace('loc00d3:SetVariable', 'unexpected:SetVariable'))
        with self.assertRaises(ValueError):
            DIAG.patch_jump('Push 0, "differentAction"\nCallFunction\nPop')

    def test_takeoff_probe_retains_one_original_jump_callback(self):
        original = 'Push 0.0, "_parent"\nGetVariable\nPush "jump"\nCallMethod\nPop'
        code = DIAG.patch_jump(original)
        self.assertEqual(code.count(original), 1)
        self.assertLess(code.index('avatar-jump-before'), code.index(original))
        self.assertGreater(code.index('avatar-jump-after'), code.index(original))

    def test_camera_probe_brackets_without_changing_body(self):
        body = 'Push register1, "_x", 10\nSetMember'
        original = 'ConstantPool "pan"\nDefineFunction2 "pan", 0, 2, false {\n' + body + '\n}\n'
        code = DIAG.patch_pan(original)
        self.assertEqual(code.count(body), 1)
        self.assertLess(code.index('camera-pre'), code.index(body))
        self.assertGreater(code.index('camera-post'), code.index(body))

    def test_baseline_output_paths_are_rejected(self):
        for folder in ('library', 'compat', 'dist', 'src', 'ruffle'):
            with self.assertRaises(ValueError):
                DIAG.output_directory(DIAG.ROOT / folder / 'diagnostics')
        with self.assertRaises(ValueError):
            DIAG.output_directory(DIAG.ROOT)

    def test_structure_guard_rejects_art_or_unlisted_action_changes(self):
        with tempfile.TemporaryDirectory() as temp:
            before, after = Path(temp) / 'before.swf', Path(temp) / 'after.swf'
            swf(before, [tag(12, b'old'), tag(9, b'color')])
            swf(after, [tag(12, b'probe'), tag(9, b'color')])
            result = DIAG.verify_structure(before, after, ['/frame_1/DoAction'])
            self.assertTrue(result['allOtherTagBodiesUnchanged'])
            with self.assertRaises(ValueError):
                DIAG.verify_structure(before, after, ['/frame_8/DoAction'])
            swf(after, [tag(12, b'probe'), tag(9, b'other')])
            with self.assertRaises(ValueError):
                DIAG.verify_structure(before, after, ['/frame_1/DoAction'])

    def test_structure_guard_descends_into_avatar_sprite(self):
        with tempfile.TemporaryDirectory() as temp:
            before, after = Path(temp) / 'before.swf', Path(temp) / 'after.swf'
            for path, action in ((before, b'old'), (after, b'probe')):
                sprite = struct.pack('<HH', 464, 1) + tag(12, action) + tag(1) + tag(0)
                swf(path, [tag(39, sprite)])
            result = DIAG.verify_structure(before, after, ['/DefineSprite_464/frame_1/DoAction'])
            self.assertEqual(result['changedActionPaths'], ['/DefineSprite_464/frame_1/DoAction'])


if __name__ == '__main__':
    unittest.main()
