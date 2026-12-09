const { v1: uuidV1 } = require('uuid');
const SHA256 = require('crypto-js/sha256');
const { getScheme } = require('./crypto/signatures');

class ChainUtil {
  static genKeyPair(schemeName) {
    return getScheme(schemeName).generateKeyPair();
  }

  static id() {
    return uuidV1();
  }

  static hash(data) {
    return SHA256(JSON.stringify(data)).toString();
  }

  // An address is the hash of the scheme and the public key. This keeps every
  // address 64 characters long, even though an ML-DSA public key is ~2 KB.
  static addressFor(schemeName, publicKey) {
    return ChainUtil.hash(`${schemeName}:${publicKey}`);
  }

  static verifySignature(schemeName, publicKey, signature, dataHash) {
    try {
      return getScheme(schemeName).verify(publicKey, signature, dataHash);
    } catch (e) {
      return false; // unknown scheme
    }
  }
}

module.exports = ChainUtil;
