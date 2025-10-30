const Block = require('./Block');

class Blockchain {
    constructor() {
        this.chain = [this.createGenesisBlock()];
        this.difficulty = 2;
        this.pendingRecords = [];
    }

    createGenesisBlock() {
        return new Block(0, Date.now(), { 
            patientId: 'genesis',
            diagnosis: 'Genesis block',
            doctor: 'system'
        }, '0');
    }

    getLatestBlock() {
        return this.chain[this.chain.length - 1];
    }

    addMedicalRecord(medicalData) {
        const newBlock = new Block(
            this.chain.length,
            Date.now(),
            medicalData,
            this.getLatestBlock().hash
        );
        
        newBlock.mineBlock(this.difficulty);
        this.chain.push(newBlock);
        
        return newBlock;
    }

    isChainValid() {
        for (let i = 1; i < this.chain.length; i++) {
            const currentBlock = this.chain[i];
            const previousBlock = this.chain[i - 1];

            if (currentBlock.hash !== currentBlock.calculateHash()) {
                return false;
            }

            if (currentBlock.previousHash !== previousBlock.hash) {
                return false;
            }
        }
        return true;
    }

    verifyMedicalRecord(patientId, recordId) {
        for (let i = 1; i < this.chain.length; i++) {
            const block = this.chain[i];
            if (block.medicalData.patientId === patientId && 
                block.medicalData.recordId === recordId) {
                return {
                    exists: true,
                    block: block,
                    verified: this.isChainValid()
                };
            }
        }
        return { exists: false, verified: false };
    }

    getAllPatientRecords(patientId) {
        const records = [];
        for (let i = 1; i < this.chain.length; i++) {
            const block = this.chain[i];
            if (block.medicalData.patientId === patientId) {
                records.push(block);
            }
        }
        return records;
    }
}

module.exports = Blockchain;