const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
})
.then(() => console.log('Connected to MongoDB Atlas'))
.catch(err => console.error('MongoDB connection error:', err));

// Import routes
const medicalRecordsRouter = require('./routes/medicalRecords');
const blockchainRouter = require('./routes/blockchain');
const dashboardRouter = require('./routes/dashboard');

// Use routes
app.use('/api/medical-records', medicalRecordsRouter);
app.use('/api/blockchain', blockchainRouter);
app.use('/api/dashboard', dashboardRouter);

// Serve frontend for all other routes
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    console.log(`Frontend is available at: http://localhost:${PORT}`);
});