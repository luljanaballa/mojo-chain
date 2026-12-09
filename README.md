# Mojo Chain – Blockchain & Cryptocurrency in Node.js

A proof-of-work blockchain with its own cryptocurrency (**Mojo / MOJO**), built from scratch in Node.js.

> Educational project that runs locally; it is not a production network.

## Features

- **Blocks & proof of work** – SHA-256 hashing with dynamic difficulty adjustment
- **Chain validation** – longest valid chain wins when nodes sync
- **Wallets** – secp256k1 key pairs (the same curve as Bitcoin) and digitally signed transactions
- **Transaction pool** – pending transactions are validated (amounts and signatures) before mining
- **Mining rewards** – miners receive 50 MOJO per block
- **Balances** – calculated from the transaction history on the chain
- **Peer-to-peer network** – nodes share chains and transactions over WebSockets
- **REST API** – Express server for transfers, mining and balances

## Tech stack

Node.js · Express · ws (WebSockets) · elliptic · crypto-js · Jest

## API

| Method | Endpoint | Description |
|---|---|---|
| GET | `/blocks` | the whole chain |
| GET | `/transactions` | pending transactions |
| POST | `/transact` | send coins – body: `{ "recipient": "...", "amount": 50 }` |
| GET | `/mine-transactions` | mine pending transactions and collect the reward |
| GET | `/balance` | wallet address and balance |
| GET | `/public-key` | wallet public key |

## Getting started

```bash
npm install
npm test          # 36 passing tests
npm start         # http://localhost:3001
```

Example:

```bash
curl -X POST http://127.0.0.1:3001/transact -H "Content-Type: application/json" \
     -d '{"recipient":"some-address","amount":70}'
curl http://127.0.0.1:3001/mine-transactions
curl http://127.0.0.1:3001/balance     # 500 - 70 + 50 = 480
```

### Running several nodes

```bash
HTTP_PORT=3002 P2P_PORT=5002 PEERS=ws://localhost:5001 npm start
```

## Configuration (`config.js`)

| Setting | Value |
|---|---|
| Initial wallet balance | 500 MOJO |
| Mining reward | 50 MOJO |
| Starting difficulty | 4 |
| Target block time | 3 s |

## Author

Luljana Balla – M.Sc. student in Quantum Information Technology, "Aleksandër Moisiu" University of Durrës
