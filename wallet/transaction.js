const ChainUtil = require('../chain-util');
const { MINING_REWARD } = require('../config');

class Transaction {
  constructor() {
    this.id = ChainUtil.id();
    this.input = null;
    this.outputs = [];
  }

  update(senderWallet, recipient, amount) {
    const senderOutput = this.outputs.find(output => output.address === senderWallet.address);

    if (amount > senderOutput.amount) {
      console.log(`Amount: ${amount} exceeds balance.`);
      return;
    }

    senderOutput.amount = senderOutput.amount - amount;
    this.outputs.push({ amount, address: recipient });
    Transaction.signTransaction(this, senderWallet);

    return this;
  }

  // krijon dhe nenshkruan nje transaksion me daljet e dhena
  static transactionWithOutputs(senderWallet, outputs) {
    const transaction = new this();
    transaction.outputs.push(...outputs);
    Transaction.signTransaction(transaction, senderWallet);
    return transaction;
  }

  static newTransaction(senderWallet, recipient, amount) {
    if (amount > senderWallet.balance) {
      console.log(`Amount: ${amount} exceeds balance.`);
      return;
    }

    return Transaction.transactionWithOutputs(senderWallet, [
      { amount: senderWallet.balance - amount, address: senderWallet.address },
      { amount, address: recipient }
    ]);
  }

  // shperblimi i minatorit: monedha te reja qe i jep vete blockchain-i
  static rewardTransaction(minerWallet, blockchainWallet) {
    return Transaction.transactionWithOutputs(blockchainWallet, [
      { amount: MINING_REWARD, address: minerWallet.address }
    ]);
  }

  // The signature covers the outputs AND every input field, so nobody can
  // change the amount, timestamp, sender or scheme without breaking it.
  static signingHash(transaction) {
    const { timestamp, amount, address, scheme, publicKey } = transaction.input;
    return ChainUtil.hash({
      id: transaction.id,
      outputs: transaction.outputs,
      input: { timestamp, amount, address, scheme, publicKey }
    });
  }

  static signTransaction(transaction, senderWallet) {
    transaction.input = {
      timestamp: Date.now(),
      amount: senderWallet.balance,
      address: senderWallet.address,
      scheme: senderWallet.scheme,
      publicKey: senderWallet.publicKey
    };
    transaction.input.signature = senderWallet.sign(Transaction.signingHash(transaction));
  }

  static verifyTransaction(transaction) {
    const { input } = transaction;
    if (!input) return false;

    // the public key must belong to the address that is spending the coins
    if (ChainUtil.addressFor(input.scheme, input.publicKey) !== input.address) return false;

    return ChainUtil.verifySignature(
      input.scheme,
      input.publicKey,
      input.signature,
      Transaction.signingHash(transaction)
    );
  }
}

module.exports = Transaction;
