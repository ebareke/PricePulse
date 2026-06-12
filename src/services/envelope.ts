/**
 * Encrypted backup envelope — pure crypto, no native dependencies, so the
 * round-trip is unit-testable. Randomness is injected by the caller
 * (expo-crypto's OS CSPRNG in the app, a deterministic stub in tests).
 *
 * Format: { app: "pricepulse", v: 1, kdf: "pbkdf2-sha256", iter, salt, iv, ct, mac }
 * - PBKDF2-SHA256 derives two independent 256-bit keys (cipher + MAC).
 * - AES-256-CBC with random IV.
 * - Encrypt-then-MAC: HMAC-SHA256 over (salt | iv | ciphertext), so a wrong
 *   passphrase or a tampered file fails cleanly before any decryption.
 */
import CryptoJS from 'crypto-js';

export type RandomBytesFn = (byteCount: number) => Uint8Array;

const PBKDF2_ITERATIONS = 10_000;
const KEY_SIZE_WORDS = 256 / 32;

interface Envelope {
  app: 'pricepulse';
  v: 1;
  kdf: 'pbkdf2-sha256';
  iter: number;
  salt: string; // hex
  iv: string; // hex
  ct: string; // base64
  mac: string; // hex
}

export class EnvelopeError extends Error {
  constructor(public code: 'BAD_FORMAT' | 'BAD_PASSPHRASE') {
    super(code);
  }
}

function toWordArray(bytes: Uint8Array): CryptoJS.lib.WordArray {
  // crypto-js full bundle supports typed arrays via lib-typedarrays.
  return CryptoJS.lib.WordArray.create(bytes as unknown as number[]);
}

function deriveKeys(passphrase: string, salt: CryptoJS.lib.WordArray, iterations: number) {
  const material = CryptoJS.PBKDF2(passphrase, salt, {
    keySize: KEY_SIZE_WORDS * 2,
    iterations,
    hasher: CryptoJS.algo.SHA256,
  });
  const words = material.words;
  const encKey = CryptoJS.lib.WordArray.create(words.slice(0, KEY_SIZE_WORDS));
  const macKey = CryptoJS.lib.WordArray.create(words.slice(KEY_SIZE_WORDS, KEY_SIZE_WORDS * 2));
  return { encKey, macKey };
}

export function encryptEnvelope(
  plaintext: string,
  passphrase: string,
  randomBytes: RandomBytesFn,
): string {
  const salt = toWordArray(randomBytes(16));
  const iv = toWordArray(randomBytes(16));
  const { encKey, macKey } = deriveKeys(passphrase, salt, PBKDF2_ITERATIONS);

  const encrypted = CryptoJS.AES.encrypt(plaintext, encKey, {
    iv,
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7,
  });
  const ct = encrypted.ciphertext;
  const macInput = salt.clone().concat(iv).concat(ct);
  const mac = CryptoJS.HmacSHA256(macInput, macKey);

  const envelope: Envelope = {
    app: 'pricepulse',
    v: 1,
    kdf: 'pbkdf2-sha256',
    iter: PBKDF2_ITERATIONS,
    salt: salt.toString(CryptoJS.enc.Hex),
    iv: iv.toString(CryptoJS.enc.Hex),
    ct: ct.toString(CryptoJS.enc.Base64),
    mac: mac.toString(CryptoJS.enc.Hex),
  };
  return JSON.stringify(envelope);
}

export function decryptEnvelope(envelopeJson: string, passphrase: string): string {
  let env: Envelope;
  try {
    env = JSON.parse(envelopeJson);
  } catch {
    throw new EnvelopeError('BAD_FORMAT');
  }
  if (env?.app !== 'pricepulse' || env.v !== 1 || env.kdf !== 'pbkdf2-sha256') {
    throw new EnvelopeError('BAD_FORMAT');
  }

  const salt = CryptoJS.enc.Hex.parse(env.salt);
  const iv = CryptoJS.enc.Hex.parse(env.iv);
  const ct = CryptoJS.enc.Base64.parse(env.ct);
  const { encKey, macKey } = deriveKeys(passphrase, salt, env.iter);

  const macInput = salt.clone().concat(iv).concat(ct);
  const expectedMac = CryptoJS.HmacSHA256(macInput, macKey).toString(CryptoJS.enc.Hex);
  if (expectedMac !== env.mac) {
    throw new EnvelopeError('BAD_PASSPHRASE');
  }

  const decrypted = CryptoJS.AES.decrypt(
    CryptoJS.lib.CipherParams.create({ ciphertext: ct }),
    encKey,
    { iv, mode: CryptoJS.mode.CBC, padding: CryptoJS.pad.Pkcs7 },
  );
  try {
    const text = decrypted.toString(CryptoJS.enc.Utf8);
    if (!text) throw new Error('empty');
    return text;
  } catch {
    throw new EnvelopeError('BAD_PASSPHRASE');
  }
}
