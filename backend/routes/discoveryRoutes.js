const express = require('express');
const { runDiscovery } = require('../controllers/discoveryController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/run', protect, runDiscovery);

module.exports = router;