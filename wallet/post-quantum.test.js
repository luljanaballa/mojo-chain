// Security tests for transactions signed with different schemes.
const Wallet = require('./index');
const Transaction = require('./transaction');
const TransactionPool = require('./transaction-pool');
const Blockchain = require('../blockchain');
const Miner = require('../app/miner');
const ChainUtil = require('../chain-util');
const { INITIAL_BALANCE, MINING_REWARD } = require('../config');

describe('wallets on different schemes', () => {
  it('can send coins to each other', () => {
    const bc = new Blockchain();
    const tp = new TransactionPool();
    const classical = new Wallet('ecdsa');
    const postQuantum = new Wallet('ml-dsa');
    const hybrid = new Wallet('hybrid');
    const p2p = { syncChains() {}, broadcastClearTransactions() {} };
    const miner = new Miner(bc, tp, hybrid, p2p);

    classical.createTransaction(postQuantum.address, 100, bc, tp); // ECDSA -> ML-DSA
    miner.mine();
    postQuantum.createTransaction(hybrid.address, 40, bc, tp);     // ML-DSA -> hybrid
    miner.mine();

    expect(new Blockchain().isValidChain(bc.chain)).toBe(true);
    expect(classical.calculateBalance(bc)).toEqual(INITIAL_BALANCE - 100);
    expect(postQuantum.calculateBalance(bc)).toEqual(INITIAL_BALANCE + 100 - 40);
    expect(hybrid.calculateBalance(bc)).toEqual(INITIAL_BALANCE + 40 + 2 * MINING_REWARD);
  });

  it('gives every wallet a 64-character address, whatever the key size', () => {
    ['ecdsa', 'ml-dsa', 'hybrid'].forEach(scheme => {
      expect(new Wallet(scheme).address).toMatch(/^[0-9a-f]{64}$/);
    });
  });
});

describe('transaction tampering', () => {
  let wallet, transaction;

  beforeEach(() => {
    wallet = new Wallet('ml-dsa');
    transaction = Transaction.newTransaction(wallet, 'r3c1p13nt', 50);
  });

  it('rejects a changed input amount', () => {
    transaction.input.amount = 9999;
    expect(Transaction.verifyTransaction(transaction)).toBe(false);
  });

  it('rejects a public key that does not belong to the sending address', () => {
    const attacker = new Wallet('ml-dsa');
    transaction.input.publicKey = attacker.publicKey;
    transaction.input.signature = attacker.sign(Transaction.signingHash(transaction));
    expect(Transaction.verifyTransaction(transaction)).toBe(false);
  });

  it('rejects a downgrade to a different scheme', () => {
    transaction.input.scheme = 'ecdsa';
    expect(Transaction.verifyTransaction(transaction)).toBe(false);
  });

  it('rejects an unknown scheme', () => {
    transaction.input.scheme = 'rsa';
    transaction.input.address = ChainUtil.addressFor('rsa', transaction.input.publicKey);
    expect(Transaction.verifyTransaction(transaction)).toBe(false);
  });
});

describe('chain validation checks transactions', () => {
  let bc, tp, sender, miner;

  beforeEach(() => {
    bc = new Blockchain();
    tp = new TransactionPool();
    sender = new Wallet('ml-dsa');
    miner = new Miner(bc, tp, new Wallet('ml-dsa'), { syncChains() {}, broadcastClearTransactions() {} });
    sender.createTransaction('r3c1p13nt', 30, bc, tp);
  });

  it('rejects a chain containing a forged transaction', () => {
    const forged = new Blockchain();
    const tx = tp.transactions[0];
    tx.outputs[1].amount = 300; // try to send more than was signed
    forged.addBlock([tx]);      // the block hash is valid, the signature is not
    expect(bc.isValidChain(forged.chain)).toBe(false);
  });

  it('rejects a block with two mining rewards', () => {
    const minerWallet = new Wallet('ml-dsa');
    const forged = new Blockchain();
    forged.addBlock([
      Transaction.rewardTransaction(minerWallet, Wallet.blockchainWallet()),
      Transaction.rewardTransaction(minerWallet, Wallet.blockchainWallet())
    ]);
    expect(bc.isValidChain(forged.chain)).toBe(false);
  });

  it('accepts a chain mined normally', () => {
    miner.mine();
    expect(new Blockchain().isValidChain(bc.chain)).toBe(true);
  });
});
