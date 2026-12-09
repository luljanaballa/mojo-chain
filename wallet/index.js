const { INITIAL_BALANCE } = require('../config');
const ChainUtil = require('../chain-util');
const Transaction = require('./transaction');

class Wallet {
  constructor() {
    this.balance = INITIAL_BALANCE;
    this.keyPair = ChainUtil.genKeyPair();
    this.publicKey = this.keyPair.getPublic().encode('hex');
  }

  toString() {
    return `Wallet -
      publicKey : ${this.publicKey.toString()}
      balance   : ${this.balance}`;
  }

  sign(dataHash) {
    return this.keyPair.sign(dataHash);
  }

  createTransaction(recipient, amount, blockchain, transactionPool) {
    // bilanci llogaritet gjithmone nga zinxhiri para se te dergohen monedha
    this.balance = this.calculateBalance(blockchain);

    if (amount > this.balance) {
      console.log(`Amount: ${amount}, exceeds current balance: ${this.balance}`);
      return;
    }

    let transaction = transactionPool.existingTransaction(this.publicKey);

    if (transaction) {
      transaction.update(this, recipient, amount);
    } else {
      transaction = Transaction.newTransaction(this, recipient, amount);
      transactionPool.updateOrAddTransaction(transaction);
    }

    return transaction;
  }

  // Bilanci real: nisur nga transaksioni i fundit qe ka derguar ky portofol
  // (ose nga bilanci fillestar), plus gjithcka qe ka marre pas tij.
  calculateBalance(blockchain) {
    const transactions = [];
    blockchain.chain.forEach(block => {
      if (!Array.isArray(block.data)) return;
      block.data.forEach(t => {
        if (t && t.input && Array.isArray(t.outputs)) transactions.push(t);
      });
    });

    let balance = INITIAL_BALANCE;
    let startTime = 0;

    const sent = transactions.filter(t => t.input.address === this.publicKey);
    if (sent.length > 0) {
      const latest = sent.reduce((prev, cur) =>
        prev.input.timestamp > cur.input.timestamp ? prev : cur);
      const own = latest.outputs.find(o => o.address === this.publicKey);
      balance = own ? own.amount : 0;
      startTime = latest.input.timestamp;
    }

    transactions.forEach(t => {
      if (t.input.timestamp > startTime) {
        t.outputs.forEach(o => {
          if (o.address === this.publicKey && t.input.address !== this.publicKey) balance += o.amount;
        });
      }
    });

    return balance;
  }

  // portofoli i vete blockchain-it, qe nenshkruan shperblimet e minatoreve
  static blockchainWallet() {
    const blockchainWallet = new this();
    blockchainWallet.address = 'blockchain-wallet';
    return blockchainWallet;
  }
}

module.exports = Wallet;
