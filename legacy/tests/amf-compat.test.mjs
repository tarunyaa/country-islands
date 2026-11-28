import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeLegacySharedObject } from '../src/runtime/amf-compat.js';

// Binary fixtures written directly from Adobe's format grammar. These helpers
// do not import or share the converter's reader/writer implementation.
const bytes = (...values) => Buffer.from(values.flat());
const join = (...parts) => Buffer.concat(parts.map((part) => Buffer.from(part)));
const u16 = (value) => { const b = Buffer.alloc(2); b.writeUInt16BE(value); return b; };
const u32 = (value) => { const b = Buffer.alloc(4); b.writeUInt32BE(value); return b; };
const f64 = (value) => { const b = Buffer.alloc(8); b.writeDoubleBE(value); return b; };
function u29(value) {
  value &= 0x1fffffff;
  if (value < 0x80) return bytes(value);
  if (value < 0x4000) return bytes((value >>> 7) | 0x80, value & 0x7f);
  if (value < 0x200000) return bytes((value >>> 14) | 0x80, ((value >>> 7) & 0x7f) | 0x80, value & 0x7f);
  return bytes((value >>> 22) | 0x80, ((value >>> 15) & 0x7f) | 0x80, ((value >>> 8) & 0x7f) | 0x80, value & 0xff);
}
const utf = (value) => { const b = Buffer.from(value); return join(u16(b.length), b); };
const string3 = (value) => { const b = Buffer.from(value); return join(u29(b.length * 2 + 1), b); };
const int3 = (value) => join(bytes(4), u29(value));
const valueString3 = (value) => join(bytes(6), string3(value));
const property3 = (name, value) => join(string3(name), value, bytes(0));
function sol(version, body, name = 'Char') {
  const result = join(bytes(0, 0xbf), u32(0), bytes(0x54, 0x43, 0x53, 0x4f, 0, 4, 0, 0, 0, 0), utf(name), u32(version), body);
  result.writeUInt32BE(result.length - 6, 2);
  return result.toString('base64');
}

// A small separate AMF0 consumer checks the produced application graph, rather
// than checking it with the AMF3 reader under test. Reserve the implicit SOL root.
function readAmf0(base64) {
  const b = Buffer.from(base64, 'base64');
  let offset = 16;
  const short = () => { const n = b.readUInt16BE(offset); offset += 2; return n; };
  const long = () => { const n = b.readUInt32BE(offset); offset += 4; return n; };
  const double = () => { const n = b.readDoubleBE(offset); offset += 8; return n; };
  const text = (length) => { const s = b.toString('utf8', offset, offset + length); offset += length; return s; };
  const name = text(short());
  assert.equal(long(), 0);
  const root = Object.create(null);
  const references = [root];
  function entries(target) {
    while (!(b[offset] === 0 && b[offset + 1] === 0 && b[offset + 2] === 9)) {
      const key = text(short());
      target[key] = value();
    }
    offset += 3;
    return target;
  }
  function value() {
    const type = b[offset++];
    switch (type) {
      case 0: return double();
      case 1: return Boolean(b[offset++]);
      case 2: return text(short());
      case 3: { const object = Object.create(null); references.push(object); return entries(object); }
      case 5: return null;
      case 6: return undefined;
      case 7: { const index = short(); assert.ok(index < references.length); return references[index]; }
      case 8: { const array = []; array.length = long(); references.push(array); return entries(array); }
      case 10: {
        const count = long();
        const array = [];
        references.push(array);
        for (let i = 0; i < count; i++) array.push(value());
        return array;
      }
      case 11: { const date = new Date(double()); short(); references.push(date); return date; }
      case 12: return text(long());
      default: assert.fail(`Unexpected output AMF0 marker ${type}`);
    }
  }
  while (offset < b.length) {
    const key = text(short());
    root[key] = value();
    assert.equal(b[offset++], 0);
  }
  assert.equal(offset, b.length);
  assert.equal(b.readUInt32BE(2), b.length - 6);
  return { name, data: root };
}

test('AMF3 gender integers and actual undefined survive as AMF0 numbers/undefined', () => {
  const original = sol(3, join(
    property3('gender', int3(0)),
    property3('otherGender', int3(1)),
    property3('age', int3(12)),
    property3('negative', int3(-268435456)),
    property3('maximum', int3(268435455)),
    property3('skinColor', int3(0xddbb88)),
    property3('missing', bytes(0)),
    property3('nullValue', bytes(1)),
    property3('ready', bytes(3)),
    property3('registered', bytes(2)),
    property3('fraction', join(bytes(5), f64(1.25))),
    property3('negativeZero', join(bytes(5), f64(-0))),
  ));
  const normalized = normalizeLegacySharedObject(original);
  assert.equal(normalized.name, 'Char');
  assert.equal(normalized.changed, true);
  assert.equal(normalized.sourceEncoding, 3);
  assert.equal(normalized.targetEncoding, 0);
  const { data } = readAmf0(normalized.base64);
  assert.equal(data.gender, 0);
  assert.equal(data.otherGender, 1);
  assert.equal(data.age, 12);
  assert.equal(data.negative, -268435456);
  assert.equal(data.maximum, 268435455);
  assert.equal(data.skinColor, 0xddbb88);
  assert.ok(Object.hasOwn(data, 'missing'));
  assert.equal(data.missing, undefined);
  assert.equal(data.nullValue, null);
  assert.equal(data.ready, true);
  assert.equal(data.registered, false);
  assert.equal(data.fraction, 1.25);
  assert.ok(Object.is(data.negativeZero, -0));
});

test('nested inventory dense arrays, object aliases and cycles preserve identity', () => {
  // First inline complex value is object ref 0; nested Early array is ref 1.
  const inventory = join(bytes(10, 11, 1), string3('Early'),
    bytes(9, 5, 1), valueString3('pig'), valueString3('bucket'),
    string3('self'), bytes(10, 0), bytes(1));
  const normalized = normalizeLegacySharedObject(sol(3, join(
    property3('inventory', inventory),
    property3('inventoryAlias', bytes(10, 0)),
    property3('arrayAlias', bytes(9, 2)),
  )));
  const { data } = readAmf0(normalized.base64);
  assert.deepEqual(data.inventory.Early, ['pig', 'bucket']);
  assert.equal(data.inventoryAlias, data.inventory);
  assert.equal(data.inventory.self, data.inventory);
  assert.equal(data.arrayAlias, data.inventory.Early);
});

test('associative arrays retain dense values, named fields and cyclic array refs', () => {
  const array = join(bytes(9, 5), string3('extra'), valueString3('kept'),
    string3('self'), bytes(9, 0), bytes(1), int3(1001), bytes(0));
  const { data } = readAmf0(normalizeLegacySharedObject(sol(3, property3('items', array))).base64);
  assert.equal(data.items.length, 2);
  assert.equal(data.items[0], 1001);
  assert.equal(data.items[1], undefined);
  assert.equal(data.items.extra, 'kept');
  assert.equal(data.items.self, data.items);
});

test('AMF3 string refs, trait refs, sealed fields and date refs survive', () => {
  const timestamp = 1700000000123;
  // String table: word=0, résumé=1, alias=2. Second string references index 1.
  const strings = join(property3('word', valueString3('résumé')), property3('alias', bytes(6, 2)));
  // New anonymous sealed trait has two fields, then a second object reuses trait0.
  const first = join(bytes(10, 0x23, 1), string3('x'), string3('y'), int3(1), int3(2));
  const second = join(bytes(10, 1), int3(3), int3(4));
  const { data } = readAmf0(normalizeLegacySharedObject(sol(3, join(strings,
    property3('first', first), property3('second', second),
    property3('date', join(bytes(8, 1), f64(timestamp))),
    property3('sameDate', bytes(8, 4)),
  ), 'TransitToken')).base64);
  assert.equal(data.word, 'résumé');
  assert.equal(data.alias, 'résumé');
  assert.deepEqual({ ...data.first }, { x: 1, y: 2 });
  assert.deepEqual({ ...data.second }, { x: 3, y: 4 });
  assert.equal(data.date.getTime(), timestamp);
  assert.equal(data.sameDate, data.date);
});

test('UTF-8 names and AMF0 long strings are encoded without truncation', () => {
  const long = '🌍'.repeat(17000);
  const original = sol(3, property3('名字', valueString3(long)));
  const { data } = readAmf0(normalizeLegacySharedObject(original).base64);
  assert.equal(data['名字'], long);
});

test('already-AMF0 input remains byte-identical, including explicit undefined', () => {
  const original = sol(0, join(utf('gender'), bytes(0), f64(1), bytes(0), utf('missing'), bytes(6, 0)));
  const result = normalizeLegacySharedObject(original);
  assert.equal(result.changed, false);
  assert.equal(result.sourceEncoding, 0);
  assert.equal(result.base64, original);
  assert.equal(readAmf0(result.base64).data.missing, undefined);
});

test('unsupported data, invalid references and malformed envelopes fail closed', () => {
  for (const marker of [7, 11, 12, 13, 14, 15, 16, 17]) {
    const original = sol(3, property3('unknown', bytes(marker)));
    assert.throws(() => normalizeLegacySharedObject(original), /unsupported AMF3 type/);
  }
  assert.throws(() => normalizeLegacySharedObject(sol(3, property3('badRef', bytes(9, 0)))), /invalid object reference/);
  assert.throws(() => normalizeLegacySharedObject(sol(3, property3('badString', bytes(6, 10)))), /invalid string reference/);
  assert.throws(() => normalizeLegacySharedObject(sol(3, property3('external', bytes(10, 7)))), /externalizable/);
  assert.throws(() => normalizeLegacySharedObject(sol(3, property3('typed', join(bytes(10, 3), string3('Class'))))), /typed object/);
  assert.throws(() => normalizeLegacySharedObject(sol(3, property3('short', bytes(5, 0)))), /truncated/);
  assert.throws(() => normalizeLegacySharedObject(sol(3, join(string3('pad'), bytes(1, 1)))), /terminator/);
  assert.throws(() => normalizeLegacySharedObject(sol(4, bytes())), /unsupported SOL encoding/);
  const mismatch = Buffer.from(sol(3, bytes()), 'base64');
  mismatch.writeUInt32BE(1, 2);
  assert.throws(() => normalizeLegacySharedObject(mismatch.toString('base64')), /length mismatch/);
  assert.throws(() => normalizeLegacySharedObject('not base64'), /base64/);
});
