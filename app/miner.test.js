const Miner = require('./miner');
const Blockchain = require('../blockchain');
const TransactionPool = require('../wallet/transaction-pool');
const Wallet = require('../wallet');
const { INITIAL_BALANCE, MINING_REWARD } = require('../config');

describe('Miner', () => {
  let bc, tp, minerWallet, sender, p2pServer, miner;

  beforeEach(() => {
    bc = new Blockchain();
    tp = new TransactionPool();
    minerWallet = new Wallet();
    sender = new Wallet();
    p2pServer = { syncChains: jest.fn(), broadcastClearTransactions: jest.fn() };
    miner = new Miner(bc, tp, minerWallet, p2pServer);
    sender.createTransaction(minerWallet.publicKey, 40, bc, tp);
  });

  it('adds a block with the valid transactions plus the reward', () => {
    const block = miner.mine();
    expect(bc.chain[bc.chain.length - 1]).toBe(block);
    expect(block.data.length).toEqual(2);
  });

  it('clears the pool and tells the peers', () => {
    miner.mine();
    expect(tp.transactions).toEqual([]);
    expect(p2pServer.syncChains).toHaveBeenCalled();
    expect(p2pServer.broadcastClearTransactions).toHaveBeenCalled();
  });

  it('gives the miner the reward and the received coins', () => {
    miner.mine();
    expect(minerWallet.calculateBalance(bc)).toEqual(INITIAL_BALANCE + 40 + MINING_REWARD);
    expect(sender.calculateBalance(bc)).toEqual(INITIAL_BALANCE - 40);
  });
});
