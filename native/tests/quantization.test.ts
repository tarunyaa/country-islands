import test from 'node:test';
import assert from 'node:assert/strict';
import { quantizeAvm1Position } from '../src/engine/quantization.ts';

test('integer-twip position writes reproduce actual walking capture discrepancies', () => {
  assert.equal(quantizeAvm1Position(1025.8666666666666), 1025.85);
  assert.equal(quantizeAvm1Position(1040.5933333333332), 1040.55);
  assert.equal(quantizeAvm1Position(1348.05 - .1025), 1347.9);
  assert.equal(quantizeAvm1Position(1255.6), 1255.6);
});

test('position helper follows toward-zero conversion rather than rounding or a parity tolerance', () => {
  assert.equal(quantizeAvm1Position(1.18), 1.15);
  assert.equal(quantizeAvm1Position(-1.18), -1.15);
  assert.equal(quantizeAvm1Position(1.149999999999), 1.1);
  assert.equal(quantizeAvm1Position(-1.149999999999), -1.1);
});
