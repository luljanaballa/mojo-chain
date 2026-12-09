const DIFFICULTY = 4;
const MINE_RATE = 3000;
const INITIAL_BALANCE = 500;
const MINING_REWARD = 50; // sa monedha merr minatori per cdo bllok

// Emri i monedhes - ndryshoje si te duash
const COIN_NAME = 'Mojo';
const COIN_SYMBOL = 'MOJO';

// Signature scheme for new wallets: 'ml-dsa' (post-quantum, default), 'hybrid' or 'ecdsa'.
// Override with the SIG_SCHEME environment variable, e.g. SIG_SCHEME=hybrid npm start
const SIGNATURE_SCHEME = process.env.SIG_SCHEME || 'ml-dsa';

module.exports = { DIFFICULTY, MINE_RATE, INITIAL_BALANCE, MINING_REWARD, COIN_NAME, COIN_SYMBOL, SIGNATURE_SCHEME };
