// Password protection (AES-256, PDF 2.0 "R6") and unlocking (RC4-40/128, AES-128, AES-256) done entirely in the browser.
const subtle = globalThis.crypto.subtle;
const text = new TextEncoder();
const concat = (...parts) => {
  const out = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let at = 0;
  for (const part of parts) { out.set(part, at); at += part.length; }
  return out;
};
const random = length => globalThis.crypto.getRandomValues(new Uint8Array(length));
const toHex = bytes => [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('');
const fromHex = hex => Uint8Array.from(hex.match(/../g) || [], pair => parseInt(pair, 16));
const sha = async (name, bytes) => new Uint8Array(await subtle.digest(name, bytes));
const passwordBytes = password => text.encode(password || '').slice(0, 127);

async function aesKey(raw, usage) { return subtle.importKey('raw', raw, 'AES-CBC', false, usage); }
// AES-CBC without padding (the PDF key blocks are exact multiples of 16 bytes).
async function aesNoPad(raw, iv, data, encrypt) {
  const key = await aesKey(raw, ['encrypt', 'decrypt']);
  if (encrypt) return new Uint8Array(await subtle.encrypt({ name: 'AES-CBC', iv }, key, data)).slice(0, data.length);
  const last = data.slice(data.length - 16);
  const closing = new Uint8Array(await subtle.encrypt({ name: 'AES-CBC', iv: last }, key, new Uint8Array(16).fill(16))).slice(0, 16);
  return new Uint8Array(await subtle.decrypt({ name: 'AES-CBC', iv }, key, concat(data, closing))).slice(0, data.length);
}
async function aesEncryptData(raw, data) {
  const iv = random(16);
  const key = await aesKey(raw, ['encrypt']);
  return concat(iv, new Uint8Array(await subtle.encrypt({ name: 'AES-CBC', iv }, key, data)));
}
async function aesDecryptData(raw, data) {
  if (data.length < 32) return new Uint8Array(0);
  const key = await aesKey(raw, ['decrypt']);
  return new Uint8Array(await subtle.decrypt({ name: 'AES-CBC', iv: data.slice(0, 16) }, key, data.slice(16)));
}
// ISO 32000-2 algorithm 2.B (revision 6 hash).
async function hash2B(password, salt, extra = new Uint8Array(0)) {
  let k = await sha('SHA-256', concat(password, salt, extra));
  for (let round = 0; ; round++) {
    const unit = concat(password, k, extra);
    const k1 = new Uint8Array(unit.length * 64);
    for (let i = 0; i < 64; i++) k1.set(unit, i * unit.length);
    const e = await aesNoPad(k.slice(0, 16), k.slice(16, 32), k1, true);
    const mod = e.slice(0, 16).reduce((total, byte) => total + byte, 0) % 3;
    k = await sha(['SHA-256', 'SHA-384', 'SHA-512'][mod], e);
    if (round >= 63 && e[e.length - 1] <= round - 31) break;
  }
  return k.slice(0, 32);
}

// ---------- MD5 and RC4 (needed only to open older protected files) ----------
function md5(input) {
  const s = [7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21];
  const K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) >>> 0);
  const length = input.length;
  const padded = new Uint8Array(((length + 8) >> 6 << 6) + 64);
  padded.set(input); padded[length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(padded.length - 8, (length * 8) >>> 0, true);
  view.setUint32(padded.length - 4, Math.floor(length * 8 / 4294967296), true);
  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  for (let offset = 0; offset < padded.length; offset += 64) {
    const m = Array.from({ length: 16 }, (_, i) => view.getUint32(offset + i * 4, true));
    let a = a0, b = b0, c = c0, d = d0;
    for (let i = 0; i < 64; i++) {
      let f, g;
      if (i < 16) { f = (b & c) | (~b & d); g = i; }
      else if (i < 32) { f = (d & b) | (~d & c); g = (5 * i + 1) % 16; }
      else if (i < 48) { f = b ^ c ^ d; g = (3 * i + 5) % 16; }
      else { f = c ^ (b | ~d); g = (7 * i) % 16; }
      f = (f + a + K[i] + m[g]) >>> 0;
      a = d; d = c; c = b;
      b = (b + ((f << s[i]) | (f >>> (32 - s[i])))) >>> 0;
    }
    a0 = (a0 + a) >>> 0; b0 = (b0 + b) >>> 0; c0 = (c0 + c) >>> 0; d0 = (d0 + d) >>> 0;
  }
  const out = new Uint8Array(16);
  const result = new DataView(out.buffer);
  [a0, b0, c0, d0].forEach((word, i) => result.setUint32(i * 4, word, true));
  return out;
}
function rc4(key, data) {
  const state = Uint8Array.from({ length: 256 }, (_, i) => i);
  for (let i = 0, j = 0; i < 256; i++) { j = (j + state[i] + key[i % key.length]) & 255; [state[i], state[j]] = [state[j], state[i]]; }
  const out = new Uint8Array(data.length);
  for (let n = 0, i = 0, j = 0; n < data.length; n++) {
    i = (i + 1) & 255; j = (j + state[i]) & 255; [state[i], state[j]] = [state[j], state[i]];
    out[n] = data[n] ^ state[(state[i] + state[j]) & 255];
  }
  return out;
}
const PAD = Uint8Array.from([0x28,0xBF,0x4E,0x5E,0x4E,0x75,0x8A,0x41,0x64,0x00,0x4E,0x56,0xFF,0xFA,0x01,0x08,0x2E,0x2E,0x00,0xB6,0xD0,0x68,0x3E,0x80,0x2F,0x0C,0xA9,0xFE,0x64,0x53,0x69,0x7A]);
const padPassword = password => concat(passwordBytes(password), PAD).slice(0, 32);

// ---------- walking every string and stream of a document ----------
function walk(PDFLib, value, onString) {
  const { PDFDict, PDFArray, PDFString, PDFHexString, PDFStream } = PDFLib;
  const dict = value instanceof PDFStream ? value.dict : value;
  const pending = [];
  const visit = (holder, key, child) => {
    if (child instanceof PDFString || child instanceof PDFHexString) pending.push([holder, key, child]);
    else if (child instanceof PDFDict || child instanceof PDFArray) walk(PDFLib, child, onString);
  };
  if (dict instanceof PDFDict) for (const [key, child] of dict.entries()) visit(dict, key, child);
  else if (dict instanceof PDFArray) for (let i = 0; i < dict.size(); i++) visit(dict, i, dict.get(i));
  return pending;
}
async function mapStrings(PDFLib, value, transform) {
  const { PDFDict, PDFArray, PDFString, PDFHexString, PDFStream, PDFName, PDFRef } = PDFLib;
  const holder = value instanceof PDFStream ? value.dict : value;
  const entries = holder instanceof PDFDict ? [...holder.entries()] : holder instanceof PDFArray ? Array.from({ length: holder.size() }, (_, i) => [i, holder.get(i)]) : [];
  for (const [key, child] of entries) {
    if (child instanceof PDFString || child instanceof PDFHexString) {
      const next = PDFHexString.of(toHex(await transform(child.asBytes())));
      if (holder instanceof PDFDict) holder.set(typeof key === 'string' ? PDFName.of(key) : key, next); else holder.set(key, next);
    } else if (child instanceof PDFDict || child instanceof PDFArray) await mapStrings(PDFLib, child, transform);
  }
}
const nameOf = (PDFLib, dict, key) => dict.get(PDFLib.PDFName.of(key))?.decodeText?.() ?? dict.get(PDFLib.PDFName.of(key))?.asString?.();
function rawStreamFrom(PDFLib, stream, bytes) {
  stream.dict.set(PDFLib.PDFName.of('Length'), PDFLib.PDFNumber.of(bytes.length));
  return PDFLib.PDFRawStream.of(stream.dict, bytes);
}

// ---------- protect ----------
export const PERMISSIONS = [
  ['print', 'Printing', 4 + 2048], ['modify', 'Editing the document', 8 + 1024], ['copy', 'Copying text and images', 16 + 512],
  ['annotate', 'Comments and form filling', 32 + 256]
];
export async function protectDocument(PDFLib, doc, { userPassword = '', ownerPassword = '', allow = {} }) {
  if (!userPassword && !ownerPassword) throw Error('Type a password to open the file, or an owner password to restrict it.');
  const { PDFName, PDFNumber, PDFHexString, PDFBool, PDFStream } = PDFLib;
  const context = doc.context;
  const user = passwordBytes(userPassword);
  const owner = passwordBytes(ownerPassword || userPassword || toHex(random(8)));
  let flags = 0;
  for (const [id, , bits] of PERMISSIONS) if (allow[id] !== false) flags |= bits;
  const P = (0xFFFFF0C0 | flags) | 0;
  const fileKey = random(32);
  const [uValidation, uKeySalt, oValidation, oKeySalt] = [random(8), random(8), random(8), random(8)];
  const U = concat(await hash2B(user, uValidation), uValidation, uKeySalt);
  const UE = await aesNoPad(await hash2B(user, uKeySalt), new Uint8Array(16), fileKey, true);
  const O = concat(await hash2B(owner, oValidation, U), oValidation, oKeySalt);
  const OE = await aesNoPad(await hash2B(owner, oKeySalt, U), new Uint8Array(16), fileKey, true);
  const permBlock = new Uint8Array(16);
  new DataView(permBlock.buffer).setInt32(0, P, true);
  permBlock.set([0xff, 0xff, 0xff, 0xff, 0x54, 0x61, 0x64, 0x62], 4);
  permBlock.set(random(4), 12);
  const Perms = await aesNoPad(fileKey, new Uint8Array(16), permBlock, true);

  for (const [ref, object] of [...context.enumerateIndirectObjects()]) {
    await mapStrings(PDFLib, object, bytes => aesEncryptData(fileKey, bytes));
    if (object instanceof PDFStream) {
      if (object.dict.get(PDFName.of('Type')) === PDFName.of('XRef')) continue;
      if (object.updateDict) object.updateDict();
      const encrypted = await aesEncryptData(fileKey, object.getContents());
      context.assign(ref, rawStreamFrom(PDFLib, object, encrypted));
    }
  }
  const crypt = context.obj({ CFM: 'AESV3', AuthEvent: 'DocOpen', Length: 32 });
  const encryption = context.obj({ Filter: 'Standard', V: 5, R: 6, Length: 256, P, StmF: 'StdCF', StrF: 'StdCF', CF: { StdCF: crypt } });
  for (const [key, value] of [['O', O], ['U', U], ['OE', OE], ['UE', UE], ['Perms', Perms]]) encryption.set(PDFName.of(key), PDFHexString.of(toHex(value)));
  encryption.set(PDFName.of('EncryptMetadata'), PDFBool.True);
  context.trailerInfo.Encrypt = context.register(encryption);
  const id = PDFHexString.of(toHex(random(16)));
  context.trailerInfo.ID = context.obj([id, id]);
  return doc.save({ useObjectStreams: false });
}

// ---------- unlock ----------
export async function isEncrypted(PDFLib, bytes) {
  try { await PDFLib.PDFDocument.load(bytes, { updateMetadata: false }); return false; }
  catch (error) { if (/encrypt/i.test(error.message || '') || error instanceof PDFLib.EncryptedPDFError) return true; throw error; }
}
export async function unlockDocument(PDFLib, bytes, password = '') {
  try { return await unlockInner(PDFLib, bytes, password); }
  catch (error) {
    if (/password|not password protected|cannot be unlocked|protection type/i.test(error.message)) throw error;
    throw Error('This kind of protected file cannot be unlocked in the browser yet.');
  }
}
async function unlockInner(PDFLib, bytes, password) {
  const { PDFName, PDFStream, PDFRawStream } = PDFLib;
  let doc;
  try { doc = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false }); }
  catch { throw Error('This kind of protected file cannot be unlocked in the browser yet.'); }
  const context = doc.context;
  const encryptRef = context.trailerInfo.Encrypt;
  const encryption = encryptRef && context.lookup(encryptRef);
  if (!encryption) throw Error('This PDF is not password protected.');
  const num = key => encryption.get(PDFName.of(key))?.asNumber?.();
  const str = key => encryption.get(PDFName.of(key))?.asBytes?.();
  if (nameOf(PDFLib, encryption, 'Filter') !== 'Standard') throw Error('This PDF uses a protection type that cannot be unlocked here.');
  const V = num('V') ?? 0, R = num('R') ?? 2, P = num('P') | 0;
  const O = str('O'), U = str('U');
  const metadata = encryption.get(PDFName.of('EncryptMetadata'))?.asBoolean?.() !== false;
  const id0 = context.trailerInfo.ID?.lookup?.(0)?.asBytes?.() ?? new Uint8Array(0);
  let fileKey;
  const pw = passwordBytes(password);
  if (R >= 5) {
    const OE = str('OE'), UE = str('UE');
    const hashFor = (salt, extra) => (R === 5 ? sha('SHA-256', concat(pw, salt, extra)) : hash2B(pw, salt, extra));
    if (toHex(await hashFor(U.slice(32, 40), new Uint8Array(0))) === toHex(U.slice(0, 32))) {
      fileKey = await aesNoPad(await hashFor(U.slice(40, 48), new Uint8Array(0)), new Uint8Array(16), UE, false);
    } else if (toHex(await hashFor(O.slice(32, 40), U.slice(0, 48))) === toHex(O.slice(0, 32))) {
      fileKey = await aesNoPad(await hashFor(O.slice(40, 48), U.slice(0, 48)), new Uint8Array(16), OE, false);
    } else throw Error('Incorrect password.');
  } else {
    const keyLength = R === 2 ? 5 : Math.max(5, (num('Length') ?? 40) / 8);
    const keyFrom = async userPad => {
      const pBytes = new Uint8Array(4); new DataView(pBytes.buffer).setInt32(0, P, true);
      let digest = md5(concat(userPad, O, pBytes, id0, R >= 4 && !metadata ? new Uint8Array(4).fill(255) : new Uint8Array(0)));
      if (R >= 3) for (let i = 0; i < 50; i++) digest = md5(digest.slice(0, keyLength));
      return digest.slice(0, keyLength);
    };
    const userMatches = async key => {
      if (R === 2) return toHex(rc4(key, PAD)) === toHex(U.slice(0, 32));
      let check = md5(concat(PAD, id0));
      for (let i = 0; i < 20; i++) check = rc4(key.map(byte => byte ^ i), check);
      return toHex(check) === toHex(U.slice(0, 16));
    };
    fileKey = await keyFrom(padPassword(password));
    if (!await userMatches(fileKey)) {
      let ownerKey = md5(padPassword(password));
      if (R >= 3) for (let i = 0; i < 50; i++) ownerKey = md5(ownerKey);
      ownerKey = ownerKey.slice(0, keyLength);
      let userPad = O.slice(0, 32);
      if (R === 2) userPad = rc4(ownerKey, userPad);
      else for (let i = 19; i >= 0; i--) userPad = rc4(ownerKey.map(byte => byte ^ i), userPad);
      fileKey = await keyFrom(userPad);
      if (!await userMatches(fileKey)) throw Error('Incorrect password.');
    }
  }
  const method = kind => {
    if (V < 4) return 'RC4';
    const filter = nameOf(PDFLib, encryption, kind) || 'Identity';
    if (filter === 'Identity') return 'None';
    const cf = encryption.get(PDFName.of('CF'))?.lookup?.(PDFName.of(filter));
    return nameOf(PDFLib, cf, 'CFM') || 'None';
  };
  const decryptWith = async (how, ref, data) => {
    if (how === 'None') return data;
    if (how === 'AESV3') return aesDecryptData(fileKey, data);
    const tail = new Uint8Array([ref.objectNumber & 255, (ref.objectNumber >> 8) & 255, (ref.objectNumber >> 16) & 255, ref.generationNumber & 255, (ref.generationNumber >> 8) & 255]);
    const aes = how === 'AESV2';
    const objectKey = md5(concat(fileKey, tail, aes ? text.encode('sAlT') : new Uint8Array(0))).slice(0, Math.min(fileKey.length + 5, 16));
    return aes ? aesDecryptData(objectKey, data) : rc4(objectKey, data);
  };
  const stringMethod = method('StrF'), streamMethod = method('StmF');
  for (const [ref, object] of [...context.enumerateIndirectObjects()]) {
    if (ref === encryptRef || ref.tag === encryptRef.tag) continue;
    await mapStrings(PDFLib, object, data => decryptWith(stringMethod, ref, data));
    if (object instanceof PDFStream) {
      const type = nameOf(PDFLib, object.dict, 'Type');
      if (type === 'XRef') continue;
      if (type === 'ObjStm') throw Error('This kind of protected file cannot be unlocked in the browser yet.');
      if (type === 'Metadata' && !metadata) continue;
      const filters = object.dict.get(PDFName.of('Filter'));
      if (filters && String(filters).includes('Crypt')) continue;
      const plain = await decryptWith(streamMethod, ref, object instanceof PDFRawStream ? object.contents : object.getContents());
      context.assign(ref, rawStreamFrom(PDFLib, object, plain));
    }
  }
  context.delete(encryptRef);
  delete context.trailerInfo.Encrypt;
  return doc.save({ useObjectStreams: false });
}
