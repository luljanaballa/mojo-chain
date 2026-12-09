const { SCHEMES, getScheme } = require('./signatures');
const ChainUtil = require('../chain-util');

const message = ChainUtil.hash('mojo');
const otherMessage = ChainUtil.hash('not mojo');

describe.each(Object.keys(SCHEMES))('signature scheme %s', name => {
  const scheme = getScheme(name);
  let keyPair, signature;

  beforeAll(() => {
    keyPair = scheme.generateKeyPair();
    signature = keyPair.sign(message);
  });

  it('produces hex-encoded keys and signatures', () => {
    expect(keyPair.publicKey).toMatch(/^[0-9a-f.]+$/);
    expect(signature).toMatch(/^[0-9a-f.]+$/);
  });

  it('verifies a valid signature', () => {
    expect(scheme.verify(keyPair.publicKey, signature, message)).toBe(true);
  });

  it('rejects a signature over a different message', () => {
    expect(scheme.verify(keyPair.publicKey, signature, otherMessage)).toBe(false);
  });

  it('rejects a signature from another key pair', () => {
    const other = scheme.generateKeyPair();
    expect(scheme.verify(other.publicKey, signature, message)).toBe(false);
  });

  it('rejects malformed input without throwing', () => {
    expect(scheme.verify(keyPair.publicKey, 'zz-not-hex', message)).toBe(false);
    expect(scheme.verify('not-a-key', signature, message)).toBe(false);
  });
});

describe('ML-DSA-65 sizes (FIPS 204)', () => {
  it('uses 1952-byte public keys and 3309-byte signatures', () => {
    const keyPair = getScheme('ml-dsa').generateKeyPair();
    expect(keyPair.publicKey.length / 2).toEqual(1952);
    expect(keyPair.sign(message).length / 2).toEqual(3309);
  });
});

describe('hybrid scheme', () => {
  const hybrid = getScheme('hybrid');
  const ecdsa = getScheme('ecdsa');
  const mlDsa = getScheme('ml-dsa');
  let keyPair, signature, keys, signatures;

  beforeAll(() => {
    keyPair = hybrid.generateKeyPair();
    signature = keyPair.sign(message);
    keys = keyPair.publicKey.split('.');
    signatures = signature.split('.');
  });

  it('is invalid if only the ECDSA half is genuine', () => {
    const forgedPq = mlDsa.generateKeyPair().sign(message);
    expect(hybrid.verify(keyPair.publicKey, `${signatures[0]}.${forgedPq}`, message)).toBe(false);
  });

  it('is invalid if only the ML-DSA half is genuine', () => {
    const forgedClassical = ecdsa.generateKeyPair().sign(message);
    expect(hybrid.verify(keyPair.publicKey, `${forgedClassical}.${signatures[1]}`, message)).toBe(false);
  });

  it('is invalid if one half is missing', () => {
    expect(hybrid.verify(keyPair.publicKey, signatures[1], message)).toBe(false);
    expect(hybrid.verify(keys[1], signature, message)).toBe(false);
  });
});

describe('getScheme', () => {
  it('throws for an unknown scheme', () => {
    expect(() => getScheme('rsa')).toThrow(/Unknown signature scheme/);
  });
});
