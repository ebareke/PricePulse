import { decryptEnvelope, encryptEnvelope, EnvelopeError } from '../src/services/envelope';

/** Deterministic pseudo-random bytes — fine for tests, never for production. */
function fakeRandom(n: number): Uint8Array {
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i++) out[i] = (i * 37 + 11) % 256;
  return out;
}

describe('backup envelope crypto', () => {
  const payload = JSON.stringify({ version: 1, products: [{ id: 1, name: 'Lait 2%' }] });

  it('round-trips with the right passphrase', () => {
    const env = encryptEnvelope(payload, 'correct horse battery', fakeRandom);
    expect(decryptEnvelope(env, 'correct horse battery')).toBe(payload);
  });

  it('does not contain the plaintext', () => {
    const env = encryptEnvelope(payload, 'secret-passphrase', fakeRandom);
    expect(env).not.toContain('Lait');
  });

  it('rejects a wrong passphrase via MAC check', () => {
    const env = encryptEnvelope(payload, 'right-pass', fakeRandom);
    expect(() => decryptEnvelope(env, 'wrong-pass')).toThrow(EnvelopeError);
    try {
      decryptEnvelope(env, 'wrong-pass');
    } catch (e) {
      expect((e as EnvelopeError).code).toBe('BAD_PASSPHRASE');
    }
  });

  it('rejects tampered ciphertext', () => {
    const env = JSON.parse(encryptEnvelope(payload, 'pass-12345', fakeRandom));
    const tampered = { ...env, ct: env.ct.slice(0, -4) + 'AAA=' };
    expect(() => decryptEnvelope(JSON.stringify(tampered), 'pass-12345')).toThrow(EnvelopeError);
  });

  it('rejects non-PricePulse files', () => {
    expect(() => decryptEnvelope('{"foo": 1}', 'x')).toThrow(EnvelopeError);
    expect(() => decryptEnvelope('not json at all', 'x')).toThrow(EnvelopeError);
  });
});
