const express = require('express');
const router = express.Router();
const Blockchain = require('../blockchain/Blockchain');

const blockchain = new Blockchain();

// Get entire blockchain
router.get('/', (req, res) => {
    res.json({
        chain: blockchain.chain,
        length: blockchain.chain.length,
        isValid: blockchain.isChainValid()
    });
});

// Get specific block
router.get('/block/:index', (req, res) => {
    const index = parseInt(req.params.index);
    if (index >= 0 && index < blockchain.chain.length) {
        res.json(blockchain.chain[index]);
    } else {
        res.status(404).json({ message: 'Block not found' });
    }
});

// Verify blockchain integrity
router.get('/verify', (req, res) => {
    const isValid = blockchain.isChainValid();
    res.json({
        isValid: isValid,
        message: isValid ? 'Blockchain is valid' : 'Blockchain is corrupted',
        length: blockchain.chain.length
    });
});

// Get blockchain stats
router.get('/stats', (req, res) => {
    res.json({
        totalBlocks: blockchain.chain.length,
        difficulty: blockchain.difficulty,
        isValid: blockchain.isChainValid(),
        genesisBlock: blockchain.chain[0],
        latestBlock: blockchain.chain[blockchain.chain.length - 1]
    });
});

module.exports = router;