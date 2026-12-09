const Wallet = require('../wallet');
const Transaction = require('../wallet/transaction');

class Miner {
  constructor(blockchain, transactionPool, wallet, p2pServer) {
    this.blockchain = blockchain;
    this.transactionPool = transactionPool;
    this.wallet = wallet;
    this.p2pServer = p2pServer;
  }

  mine() {
    // 1. merr vetem transaksionet e vlefshme nga pool-i
    const validTransactions = this.transactionPool.validTransactions();
    // 2. shto shperblimin per minatorin
    validTransactions.push(
      Transaction.rewardTransaction(this.wallet, Wallet.blockchainWallet())
    );
    // 3. krijo bllokun me keto transaksione
    const block = this.blockchain.addBlock(validTransactions);
    // 4. sinkronizo zinxhirin me nyjet e tjera
    this.p2pServer.syncChains();
    // 5. pastro pool-in lokal
    this.transactionPool.clear();
    // 6. thuaju edhe nyjeve te tjera te pastrojne pool-in
    this.p2pServer.broadcastClearTransactions();

    return block;
  }
}

module.exports = Miner;
