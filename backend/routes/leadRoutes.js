const express = require('express');
const {
  getLeads,
  createLead,
  updateLead,
  deleteLead,
  exportLeadsCsv
} = require('../controllers/leadController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getLeads);
router.get('/export/csv', exportLeadsCsv);
router.post('/', createLead);
router.patch('/:id', updateLead);
router.delete('/:id', deleteLead);

module.exports = router;