const express = require('express');
const router = express.Router();
const MedicalRecord = require('../models/MedicalRecord');

// Get dashboard statistics
router.get('/stats', async (req, res) => {
    try {
        const totalRecords = await MedicalRecord.countDocuments();
        
        // Get unique patients count
        const uniquePatients = await MedicalRecord.distinct('patientId');
        const totalPatients = uniquePatients.length;

        // Gender distribution
        const genderStats = await MedicalRecord.aggregate([
            {
                $group: {
                    _id: '$gender',
                    count: { $sum: 1 }
                }
            }
        ]);

        // Age distribution
        const ageStats = await MedicalRecord.aggregate([
            {
                $bucket: {
                    groupBy: '$age',
                    boundaries: [0, 18, 30, 45, 60, 100],
                    default: 'Other',
                    output: {
                        count: { $sum: 1 },
                        patients: { $push: '$patientName' }
                    }
                }
            }
        ]);

        // Top diagnoses
        const topDiagnoses = await MedicalRecord.aggregate([
            {
                $group: {
                    _id: '$diagnosis',
                    count: { $sum: 1 }
                }
            },
            { $sort: { count: -1 } },
            { $limit: 5 }
        ]);

        // Top doctors
        const topDoctors = await MedicalRecord.aggregate([
            {
                $group: {
                    _id: '$doctor',
                    count: { $sum: 1 }
                }
            },
            { $sort: { count: -1 } },
            { $limit: 5 }
        ]);

        // Records by hospital
        const hospitalStats = await MedicalRecord.aggregate([
            {
                $group: {
                    _id: '$hospital',
                    count: { $sum: 1 }
                }
            },
            { $sort: { count: -1 } }
        ]);

        // Monthly records trend (last 6 months)
        const sixMonthsAgo = new Date();
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

        const monthlyTrend = await MedicalRecord.aggregate([
            {
                $match: {
                    date: { $gte: sixMonthsAgo }
                }
            },
            {
                $group: {
                    _id: {
                        year: { $year: '$date' },
                        month: { $month: '$date' }
                    },
                    count: { $sum: 1 }
                }
            },
            { $sort: { '_id.year': 1, '_id.month': 1 } },
            { $limit: 6 }
        ]);

        // Recent activity (last 5 records)
        const recentActivity = await MedicalRecord.find()
            .sort({ createdAt: -1 })
            .limit(5)
            .select('patientName diagnosis doctor date');

        res.json({
            totalRecords,
            totalPatients,
            genderStats,
            ageStats,
            topDiagnoses,
            topDoctors,
            hospitalStats,
            monthlyTrend,
            recentActivity,
            lastUpdated: new Date()
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Get patient growth over time
router.get('/patient-growth', async (req, res) => {
    try {
        const growthData = await MedicalRecord.aggregate([
            {
                $group: {
                    _id: {
                        year: { $year: '$date' },
                        month: { $month: '$date' }
                    },
                    patients: { $addToSet: '$patientId' }
                }
            },
            {
                $project: {
                    _id: 0,
                    period: {
                        $concat: [
                            { $toString: '$_id.year' },
                            '-',
                            { $toString: '$_id.month' }
                        ]
                    },
                    uniquePatients: { $size: '$patients' }
                }
            },
            { $sort: { period: 1 } }
        ]);

        res.json(growthData);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;