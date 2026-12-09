// Compares the three signature schemes: speed and size.
// Usage: npm run benchmark            (prints a Markdown table)
//        ITERATIONS=500 npm run benchmark

const { performance } = require('perf_hooks');
const { SCHEMES } = require('../crypto/signatures');
const Wallet = require('../wallet');
const Transaction = require('../wallet/transaction');
const ChainUtil = require('../chain-util');

const ITERATIONS = Number(process.env.ITERATIONS) || 100;
const message = ChainUtil.hash('benchmark');
const bytes = hex => hex.replace('.', '').length / 2;

function timeIt(fn) {
  fn(); // warm-up
  const start = performance.now();
  for (let i = 0; i < ITERATIONS; i++) fn();
  return (performance.now() - start) / ITERATIONS;
}

const rows = Object.values(SCHEMES).map(scheme => {
  const keyPair = scheme.generateKeyPair();
  const signature = keyPair.sign(message);
  const transaction = Transaction.newTransaction(new Wallet(scheme.name), 'r3c1p13nt', 10);

  return {
    scheme: scheme.name,
    keygen: timeIt(() => scheme.generateKeyPair()),
    sign: timeIt(() => keyPair.sign(message)),
    verify: timeIt(() => scheme.verify(keyPair.publicKey, signature, message)),
    publicKey: bytes(keyPair.publicKey),
    signature: bytes(signature),
    transaction: Buffer.byteLength(JSON.stringify(transaction))
  };
});

const ms = n => n.toFixed(2);
console.log(`Node ${process.version}, ${ITERATIONS} iterations each\n`);
console.log('| Scheme | Key generation (ms) | Sign (ms) | Verify (ms) | Public key (bytes) | Signature (bytes) | Transaction JSON (bytes) |');
console.log('|---|---:|---:|---:|---:|---:|---:|');
rows.forEach(r => {
  console.log(`| ${r.scheme} | ${ms(r.keygen)} | ${ms(r.sign)} | ${ms(r.verify)} | ${r.publicKey} | ${r.signature} | ${r.transaction} |`);
});
