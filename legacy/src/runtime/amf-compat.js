/**
 * Pure compatibility conversion for the pinned Ruffle 0.8.0 save-helper bridge.
 * It never reads/writes storage or invents character/quest fields. The caller
 * must retain the original base64 bytes before replacing an LSO, and must limit
 * invocation to the AS2 Char/TransitToken handoff after the AS3 helper unloads.
 *
 * Independently implemented from Adobe's AMF 0/3 format specifications:
 * https://ossrs.io/lts/en-us/assets/files/amf0_spec_121207-ac97fd4db9408706cd816b681ca3918c.pdf
 * https://ossrs.io/lts/en-us/assets/files/amf3_spec_121207-5ec039969edc9d9b7cd53607ec3253d9.pdf
 * SOL envelope definition (Ruffle's upstream parser):
 * https://github.com/ruffle-rs/rust-flash-lso/blob/master/flash-lso/src/read.rs
 *
 * Envelope: 00 BF, big-endian u32(total bytes - 6), TCSO signature (10 bytes),
 * u16-length UTF-8 name, big-endian u32 AMF version, then named values followed
 * individually by 00. AMF3 string/object/trait reference tables span the body.
 * AMF0 output reserves reference slot 0 for implicit SharedObject.data, matching
 * the pinned AVM1 LSO reader; nested objects start at slot 1.
 *
 * Supported: undefined/null/booleans, signed U29 integers, doubles, UTF-8 strings,
 * anonymous sealed/dynamic objects, dense/associative arrays, dates and references
 * (including cycles). Typed/externalizable objects, XML, ByteArray, vectors and
 * dictionaries fail closed; no lossy fallback is used. Existing AMF0 is returned
 * byte-for-byte unchanged after envelope validation.
 */

const MAX_BYTES = 16 * 1024 * 1024;
const MAX_VALUES = 200_000;
const MAX_DEPTH = 256;
const MAX_REFERENCES = 65_535;
const SIGNATURE = [0x54, 0x43, 0x53, 0x4f, 0x00, 0x04, 0x00, 0x00, 0x00, 0x00];
const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });

function invalid(message) {
  throw new Error(`Legacy SharedObject: ${message}`);
}

function fromBase64(base64) {
  if (typeof base64 !== 'string' || !base64.length || base64.length > Math.ceil(MAX_BYTES / 3) * 4 ||
      base64.length % 4 || !/^[A-Za-z0-9+/]*={0,2}$/.test(base64)) {
    invalid('invalid or oversized base64 input');
  }
  let binary;
  try { binary = atob(base64); } catch { invalid('invalid base64 input'); }
  if (binary.length > MAX_BYTES || btoa(binary) !== base64) invalid('non-canonical base64 input');
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function toBase64(bytes) {
  let binary = '';
  for (let start = 0; start < bytes.length; start += 8192) {
    binary += String.fromCharCode(...bytes.subarray(start, start + 8192));
  }
  return btoa(binary);
}

class Reader {
  constructor(bytes) {
    this.bytes = bytes;
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    this.position = 0;
  }
  get remaining() { return this.bytes.length - this.position; }
  require(length) {
    if (!Number.isInteger(length) || length < 0 || length > this.remaining) invalid('truncated data');
  }
  take(length) {
    this.require(length);
    const result = this.bytes.subarray(this.position, this.position + length);
    this.position += length;
    return result;
  }
  u8() { this.require(1); return this.bytes[this.position++]; }
  u16() { this.require(2); const value = this.view.getUint16(this.position); this.position += 2; return value; }
  u32() { this.require(4); const value = this.view.getUint32(this.position); this.position += 4; return value; }
  double() { this.require(8); const value = this.view.getFloat64(this.position); this.position += 8; return value; }
  utf8(length) {
    try { return decoder.decode(this.take(length)); } catch { invalid('invalid UTF-8'); }
  }
  u29() {
    let value = 0;
    for (let index = 0; index < 3; index++) {
      const byte = this.u8();
      value = (value << 7) | (byte & 0x7f);
      if (!(byte & 0x80)) return value;
    }
    return value * 256 + this.u8();
  }
}

class Amf3Reader {
  constructor(reader) {
    this.reader = reader;
    this.strings = [];
    this.objects = [];
    this.traits = [];
    this.values = 0;
  }
  reference(table, index, kind) {
    if (index >= table.length) invalid(`invalid ${kind} reference ${index}`);
    return table[index];
  }
  addObject(object) {
    if (this.objects.length >= MAX_REFERENCES - 1) invalid('too many object references for AMF0');
    this.objects.push(object);
    return object;
  }
  string() {
    const header = this.reader.u29();
    if (!(header & 1)) return this.reference(this.strings, header >>> 1, 'string');
    const string = this.reader.utf8(header >>> 1);
    if (string) this.strings.push(string);
    return string;
  }
  entries(depth) {
    const entries = [];
    for (;;) {
      const name = this.string();
      if (name === '') return entries;
      entries.push([name, this.value(depth + 1)]);
    }
  }
  value(depth = 0) {
    if (depth > MAX_DEPTH || ++this.values > MAX_VALUES) invalid('object graph exceeds conversion limits');
    const marker = this.reader.u8();
    switch (marker) {
      case 0: return undefined;
      case 1: return null;
      case 2: return false;
      case 3: return true;
      case 4: {
        const value = this.reader.u29();
        return value & 0x10000000 ? value - 0x20000000 : value;
      }
      case 5: return this.reader.double();
      case 6: return this.string();
      case 8: {
        const header = this.reader.u29();
        if (!(header & 1)) return this.reference(this.objects, header >>> 1, 'object');
        return this.addObject({ kind: 'date', milliseconds: this.reader.double() });
      }
      case 9: {
        const header = this.reader.u29();
        if (!(header & 1)) return this.reference(this.objects, header >>> 1, 'object');
        const count = header >>> 1;
        if (count > MAX_VALUES || count > this.reader.remaining) invalid('invalid dense array length');
        const array = this.addObject({ kind: 'array', dense: [], entries: [] });
        array.entries = this.entries(depth);
        for (let index = 0; index < count; index++) array.dense.push(this.value(depth + 1));
        return array;
      }
      case 10: {
        const header = this.reader.u29();
        if (!(header & 1)) return this.reference(this.objects, header >>> 1, 'object');
        let traits;
        if (!(header & 2)) traits = this.reference(this.traits, header >>> 2, 'trait');
        else {
          if (header & 4) invalid('externalizable objects are unsupported');
          const className = this.string();
          if (className) invalid(`typed object ${className} is unsupported`);
          const count = header >>> 4;
          if (count > MAX_VALUES || count > this.reader.remaining) invalid('invalid sealed property count');
          traits = { dynamic: Boolean(header & 8), names: [] };
          for (let index = 0; index < count; index++) traits.names.push(this.string());
          this.traits.push(traits);
        }
        const object = this.addObject({ kind: 'object', entries: [] });
        for (const name of traits.names) object.entries.push([name, this.value(depth + 1)]);
        if (traits.dynamic) for (const entry of this.entries(depth)) object.entries.push(entry);
        return object;
      }
      default: invalid(`unsupported AMF3 type 0x${marker.toString(16).padStart(2, '0')}`);
    }
  }
}

class Writer {
  constructor() { this.parts = []; this.length = 0; }
  bytes(bytes) {
    this.length += bytes.length;
    if (this.length > MAX_BYTES) invalid('converted data exceeds size limit');
    this.parts.push(bytes);
  }
  u8(value) { this.bytes(Uint8Array.of(value)); }
  u16(value) {
    if (value < 0 || value > 0xffff) invalid('AMF0 u16 limit exceeded');
    const bytes = new Uint8Array(2); new DataView(bytes.buffer).setUint16(0, value); this.bytes(bytes);
  }
  u32(value) { const bytes = new Uint8Array(4); new DataView(bytes.buffer).setUint32(0, value); this.bytes(bytes); }
  double(value) { const bytes = new Uint8Array(8); new DataView(bytes.buffer).setFloat64(0, value); this.bytes(bytes); }
  name(value) { const bytes = encoder.encode(value); this.u16(bytes.length); this.bytes(bytes); }
  finish() {
    const result = new Uint8Array(this.length);
    let position = 0;
    for (const part of this.parts) { result.set(part, position); position += part.length; }
    return result;
  }
}

class Amf0Writer {
  constructor(writer, root) {
    this.writer = writer;
    // SharedObject.data occupies slot zero even though the SOL body omits it.
    this.references = new Map([[root, 0]]);
  }
  entries(entries, depth) {
    for (const [name, value] of entries) { this.writer.name(name); this.value(value, depth + 1); }
    this.writer.bytes(Uint8Array.of(0, 0, 9));
  }
  value(value, depth = 0) {
    if (depth > MAX_DEPTH) invalid('object graph exceeds conversion limits');
    const writer = this.writer;
    if (value === undefined) return writer.u8(6);
    if (value === null) return writer.u8(5);
    if (typeof value === 'boolean') { writer.u8(1); return writer.u8(Number(value)); }
    if (typeof value === 'number') { writer.u8(0); return writer.double(value); }
    if (typeof value === 'string') {
      const bytes = encoder.encode(value);
      if (bytes.length <= 0xffff) { writer.u8(2); writer.u16(bytes.length); }
      else { writer.u8(12); writer.u32(bytes.length); }
      return writer.bytes(bytes);
    }
    if (this.references.has(value)) { writer.u8(7); return writer.u16(this.references.get(value)); }
    if (this.references.size > 0xffff) invalid('too many AMF0 references');
    this.references.set(value, this.references.size);
    switch (value.kind) {
      case 'object': writer.u8(3); return this.entries(value.entries, depth);
      case 'date': writer.u8(11); writer.double(value.milliseconds); return writer.u16(0);
      case 'array':
        if (value.entries.length === 0) {
          writer.u8(10); writer.u32(value.dense.length);
          for (const item of value.dense) this.value(item, depth + 1);
          return;
        }
        writer.u8(8); writer.u32(value.dense.length);
        // AMF3 applies associative properties before dense elements. Retain that
        // order, including numeric keys, without constructing a JS user object.
        for (const [name, item] of value.entries) { writer.name(name); this.value(item, depth + 1); }
        for (let index = 0; index < value.dense.length; index++) {
          writer.name(String(index)); this.value(value.dense[index], depth + 1);
        }
        writer.bytes(Uint8Array.of(0, 0, 9));
        return;
      default: invalid('unsupported intermediate value');
    }
  }
}

/** Convert a Ruffle base64 SOL without changing its saved application values. */
export function normalizeLegacySharedObject(base64) {
  const bytes = fromBase64(base64);
  const reader = new Reader(bytes);
  if (reader.u16() !== 0x00bf) invalid('invalid SOL version');
  if (reader.u32() !== bytes.length - 6) invalid('SOL length mismatch');
  if (SIGNATURE.some((byte) => reader.u8() !== byte)) invalid('invalid SOL signature');
  const name = reader.utf8(reader.u16());
  const versionOffset = reader.position;
  const sourceEncoding = reader.u32();
  if (sourceEncoding === 0) return { base64, changed: false, sourceEncoding: 0, targetEncoding: 0, name };
  if (sourceEncoding !== 3) invalid(`unsupported SOL encoding ${sourceEncoding}`);
  const header = bytes.slice(0, reader.position);
  const amf3 = new Amf3Reader(reader);
  const root = { kind: 'object', entries: [] };
  while (reader.remaining) {
    root.entries.push([amf3.string(), amf3.value()]);
    if (reader.u8() !== 0) invalid('missing SOL property terminator');
  }
  const writer = new Writer();
  writer.bytes(header);
  const amf0 = new Amf0Writer(writer, root);
  for (const [property, value] of root.entries) {
    writer.name(property); amf0.value(value); writer.u8(0);
  }
  const result = writer.finish();
  const view = new DataView(result.buffer);
  view.setUint32(2, result.length - 6);
  view.setUint32(versionOffset, 0);
  return { base64: toBase64(result), changed: true, sourceEncoding, targetEncoding: 0, name };
}
