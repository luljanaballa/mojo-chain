# Mojo Chain – Post-Quantum Blockchain in Node.js

A proof-of-work blockchain with its own cryptocurrency (**Mojo / MOJO**), built from scratch in Node.js. Transactions can be signed with **post-quantum ML-DSA signatures (NIST FIPS 204)**, classical ECDSA, or a **hybrid** of both.

> Educational project that runs locally; it is not a production network.

## Why post-quantum?

Bitcoin, Ethereum and the first version of this chain sign transactions with **ECDSA on secp256k1**. A large enough quantum computer running **Shor's algorithm** could recover a private key from its public key and spend anyone's coins. Since 2024 NIST has standardised replacement algorithms; **ML-DSA** (formerly CRYSTALS-Dilithium) is the main standard for digital signatures, and its security rests on lattice problems that no known quantum algorithm solves efficiently.

Mojo Chain supports three signature schemes side by side:

| Scheme | Algorithm | Quantum-safe? | Use |
|---|---|---|---|
| `ecdsa` | ECDSA, secp256k1 | No | Classical baseline (same curve as Bitcoin) |
| `ml-dsa` | ML-DSA-65 (FIPS 204, security level 3) | Yes | **Default** for new wallets |
| `hybrid` | ECDSA **and** ML-DSA-65 | Yes | Valid only if both signatures verify – stays secure as long as either algorithm is unbroken (the migration strategy recommended for existing systems) |

Wallets on different schemes can send coins to each other on the same chain.

## Benchmark

`npm run benchmark` (Node 22, 300 iterations each):

| Scheme | Key generation (ms) | Sign (ms) | Verify (ms) | Public key (bytes) | Signature (bytes) | Transaction JSON (bytes) |
|---|---:|---:|---:|---:|---:|---:|
| ecdsa | 0.85 | 0.81 | 1.77 | 65 | 71 | 628 |
| ml-dsa | 2.27 | 4.23 | 3.33 | 1952 | 3309 | 10881 |
| hybrid | 2.82 | 4.15 | 4.13 | 2017 | 3380 | 11155 |

**Takeaway:** ML-DSA is only a few milliseconds slower than ECDSA, but its keys and signatures are about **30–45× larger**, so each transaction grows from ~0.6 KB to ~11 KB. For blockchains the main cost of post-quantum security is **storage and bandwidth, not CPU**.

## Security design

- **Addresses are hashes** – an address is `SHA-256(scheme + public key)`, so every address is 64 characters even though an ML-DSA public key is ~2 KB. The full public key travels in the transaction input, and nodes check that it hashes to the sending address.
- **The whole transaction is signed** – the signature covers the outputs *and* every input field (amount, timestamp, sender, scheme, public key), so none of them can be changed after signing.
- **No downgrade attacks** – the scheme is part of the address, so switching a transaction from `ml-dsa` to `ecdsa` invalidates it.
- **Chains are fully validated** – when a node receives a chain from a peer, it checks every block's hash *and* every transaction's signature, input/output totals, and that a block has at most one mining reward.

## Features

- **Blocks & proof of work** – SHA-256 hashing with dynamic difficulty adjustment
- **Chain validation** – longest valid chain wins when nodes sync
- **Wallets** – ML-DSA-65, ECDSA (secp256k1) or hybrid key pairs, with digitally signed transactions
- **Transaction pool** – pending transactions are validated (amounts and signatures) before mining
- **Mining rewards** – miners receive 50 MOJO per block
- **Balances** – calculated from the transaction history on the chain
- **Peer-to-peer network** – nodes share chains and transactions over WebSockets
- **REST API** – Express server for transfers, mining and balances

## Tech stack

Node.js · Express · ws (WebSockets) · @noble/post-quantum (ML-DSA) · elliptic (ECDSA) · crypto-js · Jest

## Project structure

```
crypto/signatures.js     ECDSA, ML-DSA and hybrid schemes behind one interface
wallet/                  wallets, transactions and the transaction pool
blockchain/              blocks, proof of work and chain validation
app/                     REST API, miner and peer-to-peer server
scripts/benchmark.js     speed and size comparison of the schemes
```

## API

| Method | Endpoint | Description |
|---|---|---|
| GET | `/blocks` | the whole chain |
| GET | `/transactions` | pending transactions |
| POST | `/transact` | send coins – body: `{ "recipient": "<address>", "amount": 50 }` |
| GET | `/mine-transactions` | mine pending transactions and collect the reward |
| GET | `/balance` | wallet address and balance |
| GET | `/wallet` | signature scheme, address and public key size of this node's wallet |
| GET | `/public-key` | wallet scheme and public key |

## Getting started

```bash
npm install
npm test                  # 65 passing tests
npm run test:all-schemes  # whole suite with ECDSA, ML-DSA and hybrid wallets
npm run benchmark
npm start                 # http://localhost:3001 (ML-DSA wallet)
```

Choose the wallet's scheme with `SIG_SCHEME`:

```bash
SIG_SCHEME=hybrid npm start
SIG_SCHEME=ecdsa npm start
```

### Running several nodes

Each node can use a different scheme:

```bash
HTTP_PORT=3001 P2P_PORT=5001 npm start
HTTP_PORT=3002 P2P_PORT=5002 PEERS=ws://localhost:5001 SIG_SCHEME=hybrid npm start
```

Send coins from node 1 to node 2:

```bash
ADDRESS=$(curl -s http://127.0.0.1:3002/wallet | node -pe "JSON.parse(require('fs').readFileSync(0)).address")
curl -X POST http://127.0.0.1:3001/transact -H "Content-Type: application/json" \
     -d "{\"recipient\":\"$ADDRESS\",\"amount\":70}"
curl http://127.0.0.1:3001/mine-transactions
curl http://127.0.0.1:3001/balance     # 500 - 70 + 50 = 480
curl http://127.0.0.1:3002/balance     # 500 + 70 = 570
```

## Configuration (`config.js`)

| Setting | Value |
|---|---|
| Signature scheme | `ml-dsa` (override with `SIG_SCHEME`) |
| Initial wallet balance | 500 MOJO |
| Mining reward | 50 MOJO |
| Starting difficulty | 4 |
| Target block time | 3 s |

## Further reading

- [NIST FIPS 204 – Module-Lattice-Based Digital Signature Standard](https://csrc.nist.gov/pubs/fips/204/final)
- [noble-post-quantum](https://github.com/paulmillr/noble-post-quantum) – the pure-JavaScript implementation used here

## Author

Luljana Balla – M.Sc. student in Quantum Information Technology, "Aleksandër Moisiu" University of Durrës
