console.log("Testing module loading...");

try {
    const express = require('express');
    console.log("✅ express loaded");
    
    const mongoose = require('mongoose');
    console.log("✅ mongoose loaded");
    
    const crypto = require('crypto-js');
    console.log("✅ crypto-js loaded");
    
    const cors = require('cors');
    console.log("✅ cors loaded");
    
    const dotenv = require('dotenv');
    console.log("✅ dotenv loaded");
    
    console.log("🎉 All modules loaded successfully!");
} catch (error) {
    console.log("❌ Error loading modules:", error.message);
}