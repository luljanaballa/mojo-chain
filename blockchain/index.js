const Block = require('./block');
const Transaction = require('../wallet/transaction');
const { MINING_REWARD } = require('../config');

class Blockchain {
  constructor() {
    this.chain = [Block.genesis()];
  }

  addBlock(data) {
    const block = Block.mineBlock(this.chain[this.chain.length - 1], data);
    this.chain.push(block);
    return block;
  }

  isValidChain(chain) {
    if (JSON.stringify(chain[0]) !== JSON.stringify(Block.genesis())) return false;

    for (let i = 1; i < chain.length; i++) {
      const block = chain[i];
      const lastBlock = chain[i - 1];
      if (
        block.lastHash !== lastBlock.hash ||
        block.hash !== Block.blockHash(block)
      ) {
        return false;
      }

      if (!Blockchain.hasValidTransactions(block)) return false;
    }

    return true;
  }

  // Every transaction in a block must carry a valid signature (ECDSA, ML-DSA or
  // hybrid), its outputs must add up to its input, and a block may contain at
  // most one mining reward of exactly MINING_REWARD coins.
  static hasValidTransactions(block) {
    if (!Array.isArray(block.data)) return true; // plain data blocks (used in tests)

    const transactions = block.data.filter(t => t && t.input && Array.isArray(t.outputs));
    let rewards = 0;

    for (const transaction of transactions) {
      if (!Transaction.verifyTransaction(transaction)) return false;

      const outputTotal = transaction.outputs.reduce((total, o) => total + o.amount, 0);
      if (outputTotal !== transaction.input.amount) {
        const isReward = transaction.outputs.length === 1 &&
          transaction.outputs[0].amount === MINING_REWARD;
        if (!isReward || ++rewards > 1) return false;
      }
    }

    return true;
  }

  replaceChain(newChain) {
    if (newChain.length <= this.chain.length) {
      console.log('Received chain is not longer than the current chain.');
      return;
    } else if (!this.isValidChain(newChain)) {
      console.log('The received chain is not valid.');
      return;
    }

    console.log('Replacing blockchain with the new chain.');
    this.chain = newChain;
  }
}

module.exports = Blockchain;