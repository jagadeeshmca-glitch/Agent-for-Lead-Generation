const express = require('express');
const { qualifyLead, draftOutreach } = require('../controllers/aiController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.post('/qualify', qualifyLead);
router.post('/outreach', draftOutreach);

module.exports = router;