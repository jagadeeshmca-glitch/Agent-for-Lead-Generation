const { qualifySingleLead, generateOutreachEmail } = require('../services/geminiService');
const { validateQualifyPayload } = require('../validators/aiValidator');

async function qualifyLead(req, res, next) {
  try {
    const errors = validateQualifyPayload(req.body);
    if (errors.length) {
      return res.status(400).json({ success: false, message: errors.join(' ') });
    }

    const result = await qualifySingleLead(req.body);
    return res.json({ success: true, qualification: result });
  } catch (err) {
    return next(err);
  }
}

async function draftOutreach(req, res, next) {
  try {
    if (!req.body.company_name || !req.body.offer) {
      return res.status(400).json({ success: false, message: 'company_name and offer are required.' });
    }
    const result = await generateOutreachEmail(req.body);
    return res.json({ success: true, outreach: result });
  } catch (err) {
    return next(err);
  }
}

module.exports = { qualifyLead, draftOutreach };