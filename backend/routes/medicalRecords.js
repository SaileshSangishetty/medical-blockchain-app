const express = require('express');
const router = express.Router();
const MedicalRecord = require('../models/MedicalRecord');
const Blockchain = require('../blockchain/Blockchain');

// Initialize blockchain
const blockchain = new Blockchain();

// Get all medical records
router.get('/', async (req, res) => {
    try {
        const records = await MedicalRecord.find().sort({ date: -1 });
        res.json(records);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Get records by patient ID
router.get('/patient/:patientId', async (req, res) => {
    try {
        const records = await MedicalRecord.find({ 
            patientId: req.params.patientId 
        }).sort({ date: -1 });
        
        res.json(records);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Search medical records
router.get('/search', async (req, res) => {
    try {
        const { query, field } = req.query;
        
        if (!query) {
            return res.status(400).json({ message: 'Search query is required' });
        }

        let searchFilter = {};
        
        switch (field) {
            case 'patientId':
                searchFilter.patientId = { $regex: query, $options: 'i' };
                break;
            case 'patientName':
                searchFilter.patientName = { $regex: query, $options: 'i' };
                break;
            case 'diagnosis':
                searchFilter.diagnosis = { $regex: query, $options: 'i' };
                break;
            case 'doctor':
                searchFilter.doctor = { $regex: query, $options: 'i' };
                break;
            case 'hospital':
                searchFilter.hospital = { $regex: query, $options: 'i' };
                break;
            case 'gender':
                searchFilter.gender = { $regex: query, $options: 'i' };
                break;
            default:
                // Search across multiple fields
                searchFilter = {
                    $or: [
                        { patientId: { $regex: query, $options: 'i' } },
                        { patientName: { $regex: query, $options: 'i' } },
                        { diagnosis: { $regex: query, $options: 'i' } },
                        { doctor: { $regex: query, $options: 'i' } },
                        { hospital: { $regex: query, $options: 'i' } },
                        { gender: { $regex: query, $options: 'i' } }
                    ]
                };
        }

        const records = await MedicalRecord.find(searchFilter).sort({ date: -1 });
        res.json({
            query,
            field: field || 'all',
            results: records,
            count: records.length
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Create new medical record
router.post('/', async (req, res) => {
    try {
        const {
            patientId,
            patientName,
            age,
            gender,
            diagnosis,
            treatment,
            doctor,
            hospital,
            symptoms,
            medications
        } = req.body;

        // Create medical record in database
        const medicalRecord = new MedicalRecord({
            patientId,
            patientName,
            age,
            gender,
            diagnosis,
            treatment,
            doctor,
            hospital,
            symptoms: symptoms || [],
            medications: medications || [],
            date: new Date() // Explicitly set current date and time
        });

        const savedRecord = await medicalRecord.save();

        // Add to blockchain
        const blockData = {
            recordId: savedRecord._id.toString(),
            patientId: savedRecord.patientId,
            patientName: savedRecord.patientName,
            age: savedRecord.age,
            gender: savedRecord.gender,
            diagnosis: savedRecord.diagnosis,
            treatment: savedRecord.treatment,
            doctor: savedRecord.doctor,
            timestamp: savedRecord.date
        };

        const newBlock = blockchain.addMedicalRecord(blockData);

        // Update record with blockchain info
        savedRecord.blockHash = newBlock.hash;
        savedRecord.blockIndex = newBlock.index;
        savedRecord.isVerified = true;
        await savedRecord.save();

        res.status(201).json({
            message: 'Medical record created and added to blockchain',
            record: savedRecord,
            block: {
                index: newBlock.index,
                hash: newBlock.hash,
                timestamp: newBlock.timestamp
            }
        });

    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// Update medical record (creates new blockchain entry)
router.put('/:id', async (req, res) => {
    try {
        const recordId = req.params.id;
        const updates = req.body;

        // Find existing record
        const existingRecord = await MedicalRecord.findById(recordId);
        if (!existingRecord) {
            return res.status(404).json({ message: 'Record not found' });
        }

        // Create updated record
        const updatedRecord = new MedicalRecord({
            ...updates,
            previousVersion: existingRecord._id, // Track version history
            date: new Date() // Update timestamp
        });

        const savedRecord = await updatedRecord.save();

        // Add to blockchain
        const blockData = {
            recordId: savedRecord._id.toString(),
            patientId: savedRecord.patientId,
            patientName: savedRecord.patientName,
            age: savedRecord.age,
            gender: savedRecord.gender,
            diagnosis: savedRecord.diagnosis,
            treatment: savedRecord.treatment,
            doctor: savedRecord.doctor,
            timestamp: savedRecord.date,
            previousVersion: existingRecord._id.toString()
        };

        const newBlock = blockchain.addMedicalRecord(blockData);

        // Update record with blockchain info
        savedRecord.blockHash = newBlock.hash;
        savedRecord.blockIndex = newBlock.index;
        savedRecord.isVerified = true;
        await savedRecord.save();

        res.json({
            message: 'Medical record updated and new block created',
            record: savedRecord,
            block: {
                index: newBlock.index,
                hash: newBlock.hash,
                timestamp: newBlock.timestamp
            }
        });

    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// Delete medical record (soft delete)
router.delete('/:id', async (req, res) => {
    try {
        const recordId = req.params.id;
        
        const record = await MedicalRecord.findById(recordId);
        if (!record) {
            return res.status(404).json({ message: 'Record not found' });
        }

        // Soft delete - you can also physically delete with: await MedicalRecord.findByIdAndDelete(recordId);
        record.isDeleted = true;
        await record.save();

        // Add deletion record to blockchain
        const blockData = {
            action: 'DELETE',
            recordId: record._id.toString(),
            patientId: record.patientId,
            patientName: record.patientName,
            age: record.age,
            gender: record.gender,
            timestamp: new Date()
        };

        const newBlock = blockchain.addMedicalRecord(blockData);

        res.json({
            message: 'Medical record deleted',
            deletedRecord: record,
            block: {
                index: newBlock.index,
                hash: newBlock.hash,
                timestamp: newBlock.timestamp
            }
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Verify medical record
router.get('/verify/:recordId', async (req, res) => {
    try {
        const record = await MedicalRecord.findById(req.params.recordId);
        if (!record) {
            return res.status(404).json({ message: 'Record not found' });
        }

        const verification = blockchain.verifyMedicalRecord(
            record.patientId, 
            record._id.toString()
        );

        res.json({
            record: record,
            blockchainVerification: verification,
            chainValid: blockchain.isChainValid()
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Get patient history from blockchain
router.get('/blockchain-history/:patientId', async (req, res) => {
    try {
        const blockchainRecords = blockchain.getAllPatientRecords(req.params.patientId);
        const dbRecords = await MedicalRecord.find({ patientId: req.params.patientId });

        res.json({
            patientId: req.params.patientId,
            blockchainRecords: blockchainRecords,
            databaseRecords: dbRecords,
            chainValid: blockchain.isChainValid()
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;