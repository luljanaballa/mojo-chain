// Signature schemes supported by Mojo Chain.
//
//  - ecdsa  : secp256k1 ECDSA (classical, same curve as Bitcoin). Broken by
//             Shor's algorithm on a large enough quantum computer.
//  - ml-dsa : ML-DSA-65 (CRYSTALS-Dilithium), the NIST post-quantum signature
//             standard FIPS 204. Security level 3 (~AES-192).
//  - hybrid : ECDSA + ML-DSA together. A signature is valid only if BOTH halves
//             verify, so it stays secure as long as either scheme is unbroken.
//             This is the transition strategy recommended for migrating
//             existing systems to post-quantum cryptography.
//
// Every scheme exposes the same interface, so the rest of the chain does not
// care which one a wallet uses:
//   generateKeyPair() -> { publicKey: hex, sign(messageHex) -> signatureHex }
//   verify(publicKeyHex, signatureHex, messageHex) -> boolean

const EC = require('elliptic').ec;
// @noble/post-quantum 0.4.x is the last release that ships CommonJS
// (later releases are ESM-only). It implements the final FIPS 204 standard.
const { ml_dsa65 } = require('@noble/post-quantum/ml-dsa');

const ec = new EC('secp256k1');
const HYBRID_SEPARATOR = '.';

const toHex = bytes => Buffer.from(bytes).toString('hex');
const fromHex = hex => new Uint8Array(Buffer.from(hex, 'hex'));
const isHex = value => typeof value === 'string' && value.length % 2 === 0 && /^[0-9a-f]*$/i.test(value);

const ecdsa = {
  name: 'ecdsa',
  generateKeyPair() {
    const keyPair = ec.genKeyPair();
    return {
      publicKey: keyPair.getPublic().encode('hex'),
      sign: messageHex => toHex(keyPair.sign(messageHex).toDER())
    };
  },
  verify(publicKey, signature, messageHex) {
    try {
      return ec.keyFromPublic(publicKey, 'hex').verify(messageHex, signature);
    } catch (e) {
      return false;
    }
  }
};

const mlDsa = {
  name: 'ml-dsa',
  generateKeyPair() {
    const { publicKey, secretKey } = ml_dsa65.keygen();
    return {
      publicKey: toHex(publicKey),
      sign: messageHex => toHex(ml_dsa65.sign(secretKey, fromHex(messageHex)))
    };
  },
  verify(publicKey, signature, messageHex) {
    if (!isHex(publicKey) || !isHex(signature) || !isHex(messageHex)) return false;
    try {
      return ml_dsa65.verify(fromHex(publicKey), fromHex(messageHex), fromHex(signature));
    } catch (e) {
      return false;
    }
  }
};

const hybrid = {
  name: 'hybrid',
  generateKeyPair() {
    const classical = ecdsa.generateKeyPair();
    const postQuantum = mlDsa.generateKeyPair();
    return {
      publicKey: classical.publicKey + HYBRID_SEPARATOR + postQuantum.publicKey,
      sign: messageHex =>
        classical.sign(messageHex) + HYBRID_SEPARATOR + postQuantum.sign(messageHex)
    };
  },
  verify(publicKey, signature, messageHex) {
    if (typeof publicKey !== 'string' || typeof signature !== 'string') return false;
    const keys = publicKey.split(HYBRID_SEPARATOR);
    const signatures = signature.split(HYBRID_SEPARATOR);
    if (keys.length !== 2 || signatures.length !== 2) return false;
    return ecdsa.verify(keys[0], signatures[0], messageHex) &&
      mlDsa.verify(keys[1], signatures[1], messageHex);
  }
};

const SCHEMES = { ecdsa, 'ml-dsa': mlDsa, hybrid };

function getScheme(name) {
  const scheme = SCHEMES[name];
  if (!scheme) {
    throw new Error(`Unknown signature scheme "${name}". Use one of: ${Object.keys(SCHEMES).join(', ')}`);
  }
  return scheme;
}

module.exports = { SCHEMES, getScheme };
