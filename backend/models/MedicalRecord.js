const mongoose = require('mongoose');

const medicalRecordSchema = new mongoose.Schema({
    patientId: {
        type: String,
        required: true,
        trim: true
    },
    patientName: {
        type: String,
        required: true,
        trim: true
    },
    age: {
        type: Number,
        required: true,
        min: 0,
        max: 150
    },
    gender: {
        type: String,
        required: true,
        enum: ['Male', 'Female', 'Other']
    },
    diagnosis: {
        type: String,
        required: true
    },
    treatment: {
        type: String,
        required: true
    },
    doctor: {
        type: String,
        required: true
    },
    hospital: {
        type: String,
        required: true
    },
    date: {
        type: Date,
        default: Date.now
    },
    symptoms: [String],
    medications: [String],
    blockHash: {
        type: String,
        unique: true
    },
    blockIndex: {
        type: Number
    },
    isVerified: {
        type: Boolean,
        default: false
    },
    isDeleted: {
        type: Boolean,
        default: false
    },
    previousVersion: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'MedicalRecord'
    }
}, {
    timestamps: true
});

// Create indexes for faster queries
medicalRecordSchema.index({ patientId: 1, date: -1 });
medicalRecordSchema.index({ blockHash: 1 });
medicalRecordSchema.index({ patientName: 'text', diagnosis: 'text', doctor: 'text' });

// Add middleware to exclude deleted records from queries
medicalRecordSchema.pre(/^find/, function(next) {
    this.where({ isDeleted: { $ne: true } });
    next();
});

// Virtual for formatted date and time
medicalRecordSchema.virtual('formattedDate').get(function() {
    return this.date.toLocaleString();
});

module.exports = mongoose.model('MedicalRecord', medicalRecordSchema);