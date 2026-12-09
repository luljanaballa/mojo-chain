const express = require('express');
const bodyParser = require('body-parser');
const Blockchain = require('../blockchain');
const P2pServer = require('./p2p-server');
const Wallet = require('../wallet');
const TransactionPool = require('../wallet/transaction-pool');
const Miner = require('./miner');
const { COIN_NAME, COIN_SYMBOL } = require('../config');

const HTTP_PORT = process.env.HTTP_PORT || 3001;

const app = express();
const bc = new Blockchain();
const wallet = new Wallet();
const tp = new TransactionPool();
const p2pServer = new P2pServer(bc, tp);
const miner = new Miner(bc, tp, wallet, p2pServer);

app.use(bodyParser.json());

app.get('/blocks', (req, res) => {
  res.json(bc.chain);
});

// shton nje bllok me te dhena te lira (per prova)
app.post('/mine', (req, res) => {
  bc.addBlock(req.body.data);
  console.log('New block added');
  p2pServer.syncChains();
  res.redirect('/blocks');
});

app.get('/transactions', (req, res) => {
  res.json(tp.transactions);
});

app.post('/transact', (req, res) => {
  const { recipient, amount } = req.body;
  const transaction = wallet.createTransaction(recipient, Number(amount), bc, tp);

  if (!transaction) {
    return res.status(400).json({ error: `Bilanci nuk mjafton. Bilanci aktual: ${wallet.balance} ${COIN_SYMBOL}` });
  }

  p2pServer.broadcastTransaction(transaction);
  res.redirect('/transactions');
});

// minon transaksionet ne pritje dhe merr shperblimin
app.get('/mine-transactions', (req, res) => {
  const block = miner.mine();
  console.log(`New block added: ${block.toString()}`);
  res.redirect('/blocks');
});

app.get('/balance', (req, res) => {
  res.json({
    coin: COIN_NAME,
    symbol: COIN_SYMBOL,
    address: wallet.address,
    balance: wallet.calculateBalance(bc)
  });
});

// details of this node's wallet, including which signature scheme it uses
app.get('/wallet', (req, res) => {
  res.json({
    scheme: wallet.scheme,
    address: wallet.address,
    publicKeyBytes: wallet.publicKey.replace('.', '').length / 2,
    publicKey: wallet.publicKey
  });
});

app.get('/public-key', (req, res) => {
  res.json({ scheme: wallet.scheme, publicKey: wallet.publicKey });
});

app.listen(HTTP_PORT, () => console.log(`${COIN_NAME} (${COIN_SYMBOL}) - listening on port: ${HTTP_PORT} - wallet scheme: ${wallet.scheme}`));
p2pServer.listen();
