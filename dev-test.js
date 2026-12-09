// Prove e shpejte: dergo monedha, mino bllokun dhe shiko bilancet
const Blockchain = require('./blockchain');
const Wallet = require('./wallet');
const TransactionPool = require('./wallet/transaction-pool');
const Miner = require('./app/miner');
const { COIN_SYMBOL } = require('./config');

const bc = new Blockchain();
const tp = new TransactionPool();
const ana = new Wallet();
const beni = new Wallet();
const fakeP2p = { syncChains() {}, broadcastClearTransactions() {} };
const miner = new Miner(bc, tp, ana, fakeP2p);

console.log('Para:', 'Ana', ana.calculateBalance(bc), COIN_SYMBOL, '| Beni', beni.calculateBalance(bc), COIN_SYMBOL);
ana.createTransaction(beni.address, 120, bc, tp);
miner.mine();
console.log('Pas: ', 'Ana', ana.calculateBalance(bc), COIN_SYMBOL, '| Beni', beni.calculateBalance(bc), COIN_SYMBOL);
console.log('Blloqe ne zinxhir:', bc.chain.length, '| skema e nenshkrimit:', ana.scheme);
