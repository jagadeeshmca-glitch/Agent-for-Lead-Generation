const { pool } = require('../db');
const { validateCreateLead, validateUpdateLead } = require('../validators/leadValidator');
const { leadsToCsv } = require('../utils/csvExport');
const { normalizeUrl } = require('../utils/helpers');

async function getLeads(req, res, next) {
  try {
    const { status, minScore, q } = req.query;
    const conditions = ['user_id = $1'];
    const params = [req.user.id];

    if (status && status !== 'all') {
      params.push(status);
      conditions.push(`status = $${params.length}`);
    }
    if (minScore !== undefined && minScore !== '') {
      params.push(Number(minScore));
      conditions.push(`fit_score >= $${params.length}`);
    }
    if (q && String(q).trim()) {
      const term = `%${String(q).trim()}%`;
      params.push(term);
      const idx = params.length;
      conditions.push(
        `(company_name ILIKE $${idx} OR niche ILIKE $${idx} OR location ILIKE $${idx} OR contact_email ILIKE $${idx})`
      );
    }

    const sql = `SELECT * FROM leads WHERE ${conditions.join(' AND ')} ORDER BY fit_score DESC, created_at DESC`;
    const result = await pool.query(sql, params);

    return res.json({ success: true, count: result.rows.length, leads: result.rows });
  } catch (err) {
    return next(err);
  }
}

async function createLead(req, res, next) {
  try {
    const errors = validateCreateLead(req.body);
    if (errors.length) {
      return res.status(400).json({ success: false, message: errors.join(' ') });
    }

    const {
      company_name,
      website,
      contact_email = 'Not found',
      niche = '',
      location = '',
      fit_score = 0,
      reasoning = '',
      outreach_email = '',
      status = 'new'
    } = req.body;

    const inserted = await pool.query(
      `INSERT INTO leads
       (user_id, company_name, website, contact_email, niche, location, fit_score, reasoning, outreach_email, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        req.user.id,
        String(company_name).trim(),
        normalizeUrl(website),
        String(contact_email || 'Not found').trim(),
        String(niche).trim(),
        String(location).trim(),
        Number(fit_score) || 0,
        String(reasoning).trim(),
        String(outreach_email).trim(),
        status
      ]
    );

    return res.status(201).json({ success: true, lead: inserted.rows[0] });
  } catch (err) {
    return next(err);
  }
}

async function updateLead(req, res, next) {
  try {
    const errors = validateUpdateLead(req.body);
    if (errors.length) {
      return res.status(400).json({ success: false, message: errors.join(' ') });
    }

    const leadId = Number(req.params.id);
    const allowedFields = ['company_name', 'website', 'contact_email', 'fit_score', 'reasoning', 'outreach_email', 'status'];
    const updates = [];
    const params = [];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        params.push(field === 'website' ? normalizeUrl(req.body[field]) : req.body[field]);
        updates.push(`${field} = $${params.length}`);
      }
    }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, message: 'No valid fields provided for update.' });
    }

    params.push(leadId, req.user.id);
    const idIdx = params.length - 1;
    const userIdx = params.length;

    const updated = await pool.query(
      `UPDATE leads SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = $${idIdx} AND user_id = $${userIdx} RETURNING *`,
      params
    );

    if (updated.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Lead not found.' });
    }

    return res.json({ success: true, lead: updated.rows[0] });
  } catch (err) {
    return next(err);
  }
}

async function deleteLead(req, res, next) {
  try {
    const leadId = Number(req.params.id);
    const deleted = await pool.query('DELETE FROM leads WHERE id = $1 AND user_id = $2 RETURNING id', [
      leadId,
      req.user.id
    ]);
    if (deleted.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Lead not found.' });
    }
    return res.json({ success: true, message: 'Lead deleted.' });
  } catch (err) {
    return next(err);
  }
}

async function exportLeadsCsv(req, res, next) {
  try {
    const result = await pool.query(
      'SELECT * FROM leads WHERE user_id = $1 ORDER BY fit_score DESC, created_at DESC',
      [req.user.id]
    );
    const csv = leadsToCsv(result.rows);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="leads.csv"');
    return res.send(csv);
  } catch (err) {
    return next(err);
  }
}

module.exports = { getLeads, createLead, updateLead, deleteLead, exportLeadsCsv };